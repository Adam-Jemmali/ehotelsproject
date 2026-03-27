from sqlalchemy import Column, Integer, String, ForeignKey, Date, Boolean, ForeignKeyConstraint
from database import BASE

class Hotel(BASE):
    __tablename__ = "hotel"

    idhotel = Column(Integer, primary_key=True, index=True)
    nom = Column(String)
    adresse = Column(String)
    categorie = Column(Integer)
    idchaine = Column(Integer)


class Chambre(BASE):
    __tablename__ = "chambre"

    numchambre = Column(Integer, primary_key=True)
    idhotel = Column(Integer, primary_key=True)

    prix = Column(Integer)
    capacite = Column(String)
    vue = Column(String)
    litsup = Column(Boolean)

class Client(BASE):
    __tablename__ = "client"

    idclient = Column(Integer, primary_key=True, index=True)
    nomcomplet = Column(String)
    nas = Column(String)
    adresse = Column(String)


class Reservation(BASE):
    __tablename__ = "reservation"

    idreservation = Column(Integer, primary_key=True, index=True)
    idclient = Column(Integer, ForeignKey("client.idclient"))
    numchambre = Column(Integer)
    idhotel = Column(Integer)
    datecheckin = Column(Date)
    datecheckout = Column(Date)
    __table_args__ = (
        ForeignKeyConstraint(
            ['numchambre', 'idhotel'],
            ['chambre.numchambre', 'chambre.idhotel']
        ),
    )