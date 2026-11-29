#!/usr/bin/env python3
"""Update the public campaign totals from a private Gumroad sales export."""
import argparse
import csv
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
import json
from pathlib import Path


CONFIG = Path(__file__).with_name("crowdfunding.json")
COLUMNS = {
    "Product ID", "Purchase ID", "Subtotal ($)", "Partial Refund ($)",
    "Fully Refunded?", "Disputed?", "Dispute won?",
}


def cents(value):
    try:
        amount = Decimal(value) * 100
    except (InvalidOperation, TypeError) as exc:
        raise ValueError("Invalid dollar amount in Gumroad export") from exc
    if not amount.is_finite() or amount < 0 or amount != amount.to_integral_value():
        raise ValueError("Expected a nonnegative USD amount with at most two decimals")
    return int(amount)


def flag(value):
    if value not in ("0", "1"):
        raise ValueError("Expected a Gumroad flag of 0 or 1")
    return value == "1"


def calculate(export, products):
    rows = csv.DictReader(export)
    if not COLUMNS.issubset(rows.fieldnames or []):
        raise ValueError("Export is missing required Gumroad sales columns")
    sales = {}
    for row in rows:
        if row["Product ID"] not in products:
            continue
        if flag(row["Fully Refunded?"]) or (flag(row["Disputed?"]) and not flag(row["Dispute won?"])):
            amount = 0
        else:
            amount = cents(row["Subtotal ($)"]) - cents(row["Partial Refund ($)"] or "0")
            if amount < 0:
                raise ValueError("Partial refund exceeds the original subtotal")
        sale_id = row["Purchase ID"]
        if not sale_id or (sale_id in sales and sales[sale_id] != amount):
            raise ValueError("Missing purchase ID or conflicting duplicate sale")
        sales[sale_id] = amount
    return sum(sales.values())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path, help="Keep the Gumroad CSV outside the site repository")
    parser.add_argument("--product", action="append", required=True, help="Campaign product permalink. Repeat for each product.")
    args = parser.parse_args()
    with args.export.open(encoding="utf-8-sig", newline="") as export:
        total = calculate(export, set(args.product))
    config = json.loads(CONFIG.read_text(encoding="utf-8"))
    config.update(raised_cents=total, reconciled_on=datetime.now(timezone.utc).date().isoformat())
    temp = CONFIG.with_suffix(".tmp")
    temp.write_text(json.dumps(config, indent=2) + "\n", encoding="utf-8")
    temp.replace(CONFIG)
    print(f"Reconciled campaign sales to ${total / 100:,.2f}")


if __name__ == "__main__":
    main()
