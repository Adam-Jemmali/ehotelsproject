from pydantic import BaseModel, Field
from datetime import date
from typing import Optional

class ReservationCreate(BaseModel):
    idclient: int = Field(..., alias="idclient")
    numchambre: int = Field(..., alias="numchambre")
    idhotel: int = Field(..., alias="idhotel")
    datecheckin: date = Field(..., alias="datecheckin")
    datecheckout: date = Field(..., alias="datecheckout")
    #mettre aliase car le scheme et db nont pas meme nom

    class Config:
        allow_population_by_field_name = True


class ReservationUpdate(BaseModel):
    idclient: Optional[int] = None
    numchambre: Optional[int] = None
    idhotel: Optional[int] = None
    datecheckin: Optional[date] = None
    datecheckout: Optional[date] = None

class ClientCreate(BaseModel):
    nomcomplet: str
    nas: str
    adresse: str

class HotelCreate(BaseModel):
    nom: str
    adresse: str
    categorie: int
    idchaine: Optional[int] = None

class ChambreCreate(BaseModel):
    numchambre: int
    idhotel: int
    prix: int
    capacite: str
    vue: Optional[str] = None
    litsup: Optional[bool] = False


class EmployeCreate(BaseModel):
    nomcomplet: str
    role: str


class LocationCreate(BaseModel):
    idclient: Optional[int] = None
    numchambre: int
    idhotel: int
    datecheckin: date
    datecheckout: date
    mode: str = "client"
    idreservation_source: Optional[int] = None