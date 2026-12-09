export interface ProductionDataPoint {
    date: string;
    energy_source: string;
    value: number | null;
}

export interface ProductionResponse{
    dataset: string
    source: string
    unit: string
    data: ProductionDataPoint[]
}
