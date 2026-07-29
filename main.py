from datetime import date

from fastapi import FastAPI, Depends, HTTPException, Query, Request
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
import models
from database import SessionLocal, engine, BASE
from schemas import (
    ReservationCreate,
    ReservationUpdate,
    ClientCreate,
    HotelCreate,
    ChambreCreate,
    EmployeCreate,
    LocationCreate,
)
from fastapi.templating import Jinja2Templates

app = FastAPI()

# Serve static files from templates/assets
app.mount("/templates", StaticFiles(directory="templates"), name="static")
BASE.metadata.create_all(bind=engine)

templates = Jinja2Templates(directory="templates")

demo_employes = []
demo_locations = []


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.get("/")
#mettre html 
def ui_home(request: Request):
    return templates.TemplateResponse(request, "index.html")


@app.get("/search")
def search_rooms(capacite: str = None, prix_max: int = None, db: Session = Depends(get_db)):

    query = db.query(models.Chambre)

    if capacite:
        query = query.filter(models.Chambre.capacite == capacite)

    if prix_max:
        query = query.filter(models.Chambre.prix <= prix_max)

    return query.all()


@app.get("/recherche-avance")
def chambre_recherche_avance(
    datecheckin: date | None = None,
    datecheckout: date | None = None,
    capacite: str | None = None,
    superficie: int | None = None,
    chaine: int | None = None,
    categorie: int | None = None,
    nombre_chambres: int | None = Query(default=None, ge=1),
    prix_max: int | None = Query(default=None, ge=0),
    db: Session = Depends(get_db),
):
    query = db.query(models.Chambre, models.Hotel).join(
        models.Hotel,
        models.Chambre.idhotel == models.Hotel.idhotel,
    )

    if capacite:
        query = query.filter(models.Chambre.capacite == capacite)
    if prix_max is not None:
        query = query.filter(models.Chambre.prix <= prix_max)
    if chaine is not None:
        query = query.filter(models.Hotel.idchaine == chaine)
    if categorie is not None:
        query = query.filter(models.Hotel.categorie == categorie)

    rows = query.all()

    chambres_par_hotel = {}
    for chambre, _hotel in rows:
        chambres_par_hotel[chambre.idhotel] = chambres_par_hotel.get(chambre.idhotel, 0) + 1

    reserved_chambers = set()
    if datecheckin and datecheckout:
        overlapping_reservations = db.query(models.Reservation).filter(
            models.Reservation.datecheckin < datecheckout,
            models.Reservation.datecheckout > datecheckin,
        ).all()
        for res in overlapping_reservations:
            reserved_chambers.add((res.numchambre, res.idhotel))

    results = []    
    for chambre, hotel in rows:
        if nombre_chambres is not None and chambres_par_hotel.get(chambre.idhotel, 0) < nombre_chambres:
            continue

        if (chambre.numchambre, chambre.idhotel) in reserved_chambers:
            continue

        results.append(
            {
                "numchambre": chambre.numchambre,
                "idhotel": chambre.idhotel,
                "prix": chambre.prix,
                "capacite": chambre.capacite,
                "vue": chambre.vue,
                "litsup": chambre.litsup,
                "nom_hotel": hotel.nom,
                "categorie": hotel.categorie,
                "chaine": hotel.idchaine,
                "superficie": superficie,
                "datecheckin": datecheckin,
                "datecheckout": datecheckout,
            }
        )

    return {
        "criteres": {
            "datecheckin": datecheckin,
            "datecheckout": datecheckout,
            "capacite": capacite,
            "superficie": superficie,
            "chaine": chaine,
            "categorie": categorie,
            "nombre_chambres": nombre_chambres,
            "prix_max": prix_max,
        },
        "resultats": results,
       
    }


#post une reservation via via client

@app.post("/reservation")
def create_reservation(res: ReservationCreate, db: Session = Depends(get_db)):

    chambre = db.query(models.Chambre).filter(
        models.Chambre.numchambre == res.numchambre,
        models.Chambre.idhotel == res.idhotel
    ).first()
    
    if not chambre:
        raise HTTPException(status_code=400, detail="Chambre et hotel sont occupe")
    
    # 
    if res.datecheckout < res.datecheckin:
        raise HTTPException(status_code=400, detail="Checkout doit etre apres Checkin.")
    

    new_res = models.Reservation(
        idclient=res.idclient,
        numchambre=res.numchambre,
        idhotel=res.idhotel,
        datecheckin=res.datecheckin,
        datecheckout=res.datecheckout
    )
    
    db.add(new_res)
    db.commit()
    db.refresh(new_res)
    
    return new_res

@app.get("/reservation/{idReservation}")
def get_reservation(idReservation: int, db: Session = Depends(get_db)):
    res = db.query(models.Reservation).filter(models.Reservation.idreservation == idReservation).first()
    if not res:
        raise HTTPException(status_code=404, detail="Reservation not found")
    return res

# PUT
@app.put("/reservation/{idReservation}")
def update_reservation(idReservation: int, res_update: ReservationUpdate, db: Session = Depends(get_db)):
    res = db.query(models.Reservation).filter(models.Reservation.idreservation == idReservation).first()
    if not res:
        raise HTTPException(status_code=404, detail="Reservation pas    trouve")

    if res_update.idclient is not None:
        res.idclient = res_update.idclient
    if res_update.numchambre is not None:
        res.numchambre = res_update.numchambre
    if res_update.idhotel is not None:
        res.idhotel = res_update.idhotel
    if res_update.datecheckin is not None:
        res.datecheckin = res_update.datecheckin
    if res_update.datecheckout is not None:
        res.datecheckout = res_update.datecheckout

    # Validate chambre + hotel combination exists
    chambre = db.query(models.Chambre).filter(
        models.Chambre.numchambre == res.numchambre,
        models.Chambre.idhotel == res.idhotel
    ).first()
    if not chambre:
        raise HTTPException(status_code=400, detail="Chambre / Hotel nexiste pas.")

    # Validate dates
    if res.datecheckout < res.datecheckin:
        raise HTTPException(status_code=400, detail="Check-out date apres  check-in date.")

    db.commit()
    db.refresh(res)
    return res

# 
@app.delete("/reservation/{idReservation}")
def delete_reservation(idReservation: int, db: Session = Depends(get_db)):
    res = db.query(models.Reservation).filter(models.Reservation.idreservation == idReservation).first()
    if not res:
        raise HTTPException(status_code=404, detail="Reservation pas trouve")
    
    db.delete(res)
    db.commit()
    return {"detail": "Reservation enleve"}





@app.post("/employe")
def create_employe(employe: EmployeCreate):
    idemploye = len(demo_employes) + 1
    saved = {
        "idemploye": idemploye,
        "nomcomplet": employe.nomcomplet,
        "role": employe.role,
    }
    demo_employes.append(saved)
    return saved


@app.get("/employe")
def list_employes():
    return demo_employes


@app.delete("/employe/{idemploye}")
def delete_employe(idemploye: int):
    for index, employe in enumerate(demo_employes):
        if employe["idemploye"] == idemploye:
            removed = demo_employes.pop(index)
            return {"message": "Employe enleve", "employe": removed}
    raise HTTPException(status_code=404, detail="Employe pas trouve")

@app.post("/client")
def create_client(client: ClientCreate, db: Session = Depends(get_db)):
    new_client = models.Client(
        nomcomplet=client.nomcomplet,
        nas=client.nas,
        adresse=client.adresse
    )
    db.add(new_client)
    db.commit()
    db.refresh(new_client)
    return new_client

@app.get("/client/{client_id}")
def get_client(client_id: int, db: Session = Depends(get_db)):
    client = db.query(models.Client).filter(models.Client.idclient == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client pas trouve")
    return client

@app.put("/client/{client_id}")
def update_client(client_id: int, client: ClientCreate, db: Session = Depends(get_db)):
    db_client = db.query(models.Client).filter(models.Client.idclient == client_id).first()
    if not db_client:
        raise HTTPException(status_code=404, detail="Client pas trouve")
    db_client.nomcomplet = client.nomcomplet
    db_client.nas = client.nas
    db_client.adresse = client.adresse
    db.commit()
    db.refresh(db_client)
    return db_client

@app.delete("/client/{client_id}")
def delete_client(client_id: int, db: Session = Depends(get_db)):
    db_client = db.query(models.Client).filter(models.Client.idclient == client_id).first()
    if not db_client:
        raise HTTPException(status_code=404, detail="Client pas trouve")
    db.delete(db_client)
    db.commit()
    return {"message": "Client enleve"}

@app.post("/hotel")
def create_hotel(hotel: HotelCreate, db: Session = Depends(get_db)):
    new_hotel = models.Hotel(
        nom=hotel.nom,
        adresse=hotel.adresse,
        categorie=hotel.categorie,
        idchaine=hotel.idchaine
    )
    db.add(new_hotel)
    db.commit()
    db.refresh(new_hotel)
    return new_hotel

@app.get("/hotel/{hotel_id}")
def get_hotel(hotel_id: int, db: Session = Depends(get_db)):
    hotel = db.query(models.Hotel).filter(models.Hotel.idhotel == hotel_id).first()
    if not hotel:
        raise HTTPException(status_code=404, detail="Hotel pas trouve")
    return hotel

@app.put("/hotel/{hotel_id}")
def update_hotel(hotel_id: int, hotel: HotelCreate, db: Session = Depends(get_db)):
    db_hotel = db.query(models.Hotel).filter(models.Hotel.idhotel == hotel_id).first()
    if not db_hotel:
        raise HTTPException(status_code=404, detail="Hotel pas trouve")
    db_hotel.nom = hotel.nom
    db_hotel.adresse = hotel.adresse
    db_hotel.categorie = hotel.categorie
    db_hotel.idchaine = hotel.idchaine
    db.commit()
    db.refresh(db_hotel)
    return db_hotel

@app.delete("/hotel/{hotel_id}")
def delete_hotel(hotel_id: int, db: Session = Depends(get_db)):
    db_hotel = db.query(models.Hotel).filter(models.Hotel.idhotel == hotel_id).first()
    if not db_hotel:
        raise HTTPException(status_code=404, detail="Hotel ppas trouve")
    db.delete(db_hotel)
    db.commit()
    return {"message": "Hotel enleve"}
#chambre
@app.post("/chambre")
def create_chambre(chambre: ChambreCreate, db: Session = Depends(get_db)):
    new_chambre = models.Chambre(
        numchambre=chambre.numchambre,
        idhotel=chambre.idhotel,
        prix=chambre.prix,
        capacite=chambre.capacite,
        vue=chambre.vue,
        litsup=chambre.litsup
    )
    db.add(new_chambre)
    db.commit()
    db.refresh(new_chambre)
    return new_chambre

@app.get("/chambre/{numchambre}/{idhotel}")
def get_chambre(numchambre: int, idhotel: int, db: Session = Depends(get_db)):
    chambre = db.query(models.Chambre).filter(
        models.Chambre.numchambre == numchambre,
        models.Chambre.idhotel == idhotel
    ).first()
    if not chambre:
        raise HTTPException(status_code=404, detail="Chambre pas trouve")
    return chambre

@app.put("/chambre/{numchambre}/{idhotel}")
def update_chambre(numchambre: int, idhotel: int, chambre: ChambreCreate, db: Session = Depends(get_db)):
    db_chambre = db.query(models.Chambre).filter(
        models.Chambre.numchambre == numchambre,
        models.Chambre.idhotel == idhotel
    ).first()
    if not db_chambre:
        raise HTTPException(status_code=404, detail="Chambre pas trouve")
    db_chambre.prix = chambre.prix
    db_chambre.capacite = chambre.capacite
    db_chambre.vue = chambre.vue
    db_chambre.litsup = chambre.litsup
    db.commit()
    db.refresh(db_chambre)
    return db_chambre

@app.delete("/chambre/{numchambre}/{idhotel}")
def delete_chambre(numchambre: int, idhotel: int, db: Session = Depends(get_db)):
    db_chambre = db.query(models.Chambre).filter(
        models.Chambre.numchambre == numchambre,
        models.Chambre.idhotel == idhotel
    ).first()
    if not db_chambre:
        raise HTTPException(status_code=404, detail="Chambre pas trouve")
    db.delete(db_chambre)
    db.commit()
    return {"message": "Chambre enleve"}