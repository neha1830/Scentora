"""Resolve display / cart price from actual, selling, and discount fields."""


def resolve_selling_price(
    actual_price,
    selling_price=None,
    discount_percent=None,
) -> float | None:
    """Selling price: explicit selling > discount off actual > actual (whole rupees)."""
    if actual_price is None:
        return None
    actual = float(actual_price)

    if selling_price is not None and selling_price != "":
        return float(round(float(selling_price)))

    if discount_percent is not None and discount_percent != "":
        pct = float(discount_percent)
        if pct > 0:
            return float(round(actual * (1 - pct / 100)))

    return float(round(actual))


def _display_discount_percent(actual: float, selling: float | None, stored) -> int | None:
    if stored is not None and float(stored) > 0:
        return int(round(float(stored)))
    if selling is not None and actual > 0 and selling < actual:
        return int(round((1 - selling / actual) * 100))
    return None


def variant_to_dict(variant) -> dict:
    selling = resolve_selling_price(
        variant.actual_price,
        variant.selling_price,
        variant.discount_percent,
    )
    actual = float(round(float(variant.actual_price)))
    discount = _display_discount_percent(actual, selling, variant.discount_percent)
    return {
        "id": variant.id,
        "size_ml": variant.size_ml,
        "actual_price": actual,
        "selling_price": selling,
        "discount_percent": discount,
        "has_discount": selling is not None and selling < actual,
    }


def variant_to_admin_dict(variant) -> dict:
    """Admin form fields — raw selling/discount plus resolved price for preview."""
    resolved = resolve_selling_price(
        variant.actual_price,
        variant.selling_price,
        variant.discount_percent,
    )
    actual = float(round(float(variant.actual_price)))
    stored_selling = (
        float(round(float(variant.selling_price)))
        if variant.selling_price is not None
        else None
    )
    discount = _display_discount_percent(actual, resolved, variant.discount_percent)
    return {
        "id": variant.id,
        "size_ml": variant.size_ml,
        "actual_price": actual,
        "selling_price": stored_selling,
        "discount_percent": discount,
        "resolved_selling_price": resolved,
    }
