# Official NIT Trichy Business Costing & Variance Engine

def calculate_weighted_average_rate(
    opening_qty: float,
    opening_rate: float,
    new_qty: float,
    new_rate: float,
) -> float:
    """
    Weighted-average valuation formula:
    ((Opening Qty * Opening Rate) + (New Qty * New Rate)) / Total Qty
    Example: ((100 * 42) + (60 * 45)) / 160 = 43.125
    """
    total_qty = opening_qty + new_qty
    if total_qty == 0:
        return 0.0
    return ((opening_qty * opening_rate) + (new_qty * new_rate)) / total_qty

def calculate_batch_cost(
    flour_kg: float,
    flour_rate: float,
    oil_litres: float,
    oil_rate: float,
    spice_kg: float,
    spice_rate: float,
    pouches_count: int,
    pouch_rate: float,
    cartons_count: int,
    carton_rate: float,
    labour_cost: float = 1200.0,
    overhead_cost: float = 600.0,
) -> dict:
    flour_cost = flour_kg * flour_rate
    oil_cost = oil_litres * oil_rate
    spice_cost = spice_kg * spice_rate
    pouches_cost = pouches_count * pouch_rate
    cartons_cost = cartons_count * carton_rate
    total_cost = flour_cost + oil_cost + spice_cost + pouches_cost + cartons_cost + labour_cost + overhead_cost

    return {
        "flour_cost": round(flour_cost, 2),
        "oil_cost": round(oil_cost, 2),
        "spice_mix_cost": round(spice_cost, 2),
        "pouches_cost": round(pouches_cost, 2),
        "cartons_cost": round(cartons_cost, 2),
        "labour_cost": round(labour_cost, 2),
        "overhead_cost": round(overhead_cost, 2),
        "total_batch_cost": round(total_cost, 2),
    }

def calculate_variances(
    actual_good_output: int,
    planned_output: int = 200,
    actual_oil_litres: float = 10.5,
    planned_oil_litres: float = 10.0,
) -> dict:
    yield_var = ((actual_good_output - planned_output) / planned_output) * 100
    oil_var = ((actual_oil_litres - planned_oil_litres) / planned_oil_litres) * 100
    return {
        "yield_variance_percent": round(yield_var, 1),
        "oil_variance_percent": round(oil_var, 1),
    }
