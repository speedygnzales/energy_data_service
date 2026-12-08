from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from fastapi.middleware.cors import CORSMiddleware
from app.api_handler import (
    SWISS_POPULATION,
    DatasetsApiResponse,
    ExternalAPIError,
    ExternalAPITimeout,
    StromverbrauchApiResponse,
    StromproduktionApiResponse,
    fetch_consumption,
    fetch_datasets,
    fetch_production,
)


app = FastAPI(title="Energy Data Service")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

ERROR_RESPONSES = {
    502: {"description": "Energy data source failed or sent invalid data"},
    504: {"description": "Energy data source did not respond in time"},
}

class ConsumptionPerCapitaResponse(BaseModel):
    year: int = Field(description="Year of the data")
    days: int = Field(description="Number of days with data")
    avg_final_consumption_gwh_per_day: float = Field(
        description="Average final electricity consumption of Switzerland per day, in GWh"
    )
    kwh_per_person_per_day: float = Field(
        description="Average final electricity consumption per person per day, in kWh"
    )
    kwh_per_person_per_year: int = Field(
        description="Final electricity consumption per person for the whole year, in kWh"
    )

class ProductionDataPoint(BaseModel):
    date: str
    energy_source: str
    value: float | None

class ProductionResponse(BaseModel):
    dataset: str
    source: str
    unit: str
    data: list[ProductionDataPoint]


@app.get("/")
def read_root() -> dict[str, str]:
    return {"service": "Energy Data Service"}


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/datasets", 
         response_model=DatasetsApiResponse, 
         responses=ERROR_RESPONSES
)
def get_datasets():
    try:
        return fetch_datasets()
    except ExternalAPITimeout as exc:
        raise HTTPException(status_code=504, detail=str(exc))
    except ExternalAPIError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

@app.get(
    "/consumption/per-capita",
    response_model=ConsumptionPerCapitaResponse,
    responses=ERROR_RESPONSES,
)
def get_consumption_per_capita(year: int = 2025) -> ConsumptionPerCapitaResponse:
    try:
        records: StromverbrauchApiResponse = fetch_consumption(year)
    except ExternalAPITimeout as exc:
        raise HTTPException(status_code=504, detail=str(exc))
    except ExternalAPIError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    if not records.data:
        raise HTTPException(status_code=404, detail=f"No consumption data for {year}")

    total_gwh = 0
    for record in records.data:
        total_gwh += record.endverbrauch_gwh

    days = len(records.data)
    avg_gwh_per_day = total_gwh / days
    kwh_per_person_per_day = avg_gwh_per_day * 1_000_000 / SWISS_POPULATION

    return ConsumptionPerCapitaResponse(
        year=year,
        days=days,
        avg_final_consumption_gwh_per_day=round(avg_gwh_per_day, 1),
        kwh_per_person_per_day=round(kwh_per_person_per_day, 1),
        kwh_per_person_per_year=round(kwh_per_person_per_day * days),
    )

@app.get("/energy/production", 
         response_model=ProductionResponse, 
         responses=ERROR_RESPONSES
)
def get_production(days: int = 30):
    try:
        records: StromproduktionApiResponse = fetch_production(days)
    except ExternalAPITimeout as exc:
        raise HTTPException(status_code=504, detail=str(exc))
    except ExternalAPIError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    data_points = []
    for record in records.data:
        data_points.append(
            ProductionDataPoint(
                date=record.datum,
                energy_source=record.energietraeger,
                value=record.produktion_gwh
            )
        )

    data_points.sort(key=lambda p: (p.date, p.energy_source))

    return ProductionResponse(
        dataset="electricity_production",
        source="stromproduktion-swissgrid",
        unit="GWh",
        data=data_points,
    )
