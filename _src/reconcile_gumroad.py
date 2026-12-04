#!/usr/bin/env python3
"""Update the public campaign total from Gumroad's Sales API or a private CSV."""
import argparse
import csv
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
import json
import os
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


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


def gumroad_pages(token, product_id, cutoff):
    query = {"product_id": product_id, "after": cutoff.date().isoformat()}
    seen_keys = set()
    while True:
        request = Request(
            "https://api.gumroad.com/v2/sales?" + urlencode(query),
            headers={"Authorization": f"Bearer {token}", "Accept": "application/json"},
        )
        try:
            with urlopen(request, timeout=30) as response:
                page = json.load(response)
        except HTTPError as exc:
            raise ValueError(f"Gumroad Sales API returned HTTP {exc.code}") from None
        except (URLError, TimeoutError, json.JSONDecodeError):
            raise ValueError("Could not read the Gumroad Sales API response") from None
        if page.get("success") is not True or not isinstance(page.get("sales"), list):
            raise ValueError("Unexpected Gumroad Sales API response")
        yield page["sales"]
        next_key = page.get("next_page_key")
        if not next_key:
            return
        if not isinstance(next_key, str) or next_key in seen_keys:
            raise ValueError("Invalid Gumroad pagination cursor")
        seen_keys.add(next_key)
        query["page_key"] = next_key


def confirmed_cents(sale):
    for field in ("refunded", "partially_refunded", "disputed", "dispute_won"):
        if type(sale[field]) is not bool:
            raise ValueError("Unexpected Gumroad refund or dispute status")
    if sale["refunded"] or sale.get("chargedback") or (sale["disputed"] and not sale["dispute_won"]):
        return 0
    amount = sale["price"]  # Gumroad's canonical USD subtotal in cents.
    if type(amount) is not int or amount < 0:
        raise ValueError("Unexpected Gumroad sale subtotal")
    if sale["partially_refunded"]:
        if sale["currency"].lower() != "usd":
            raise ValueError("Gumroad did not provide a USD subtotal after a partial refund")
        remaining = cents(sale["amount_refundable_in_currency"].replace(",", ""))
        if remaining > amount:
            raise ValueError("Gumroad refundable balance exceeds the sale subtotal")
        return remaining
    return amount


def calculate_api(pages, product_id, cutoff):
    sales = {}
    for page in pages:
        for sale in page:
            if sale["product_id"] != product_id:
                raise ValueError("Gumroad returned a sale for the wrong product")
            if datetime.fromisoformat(sale["created_at"]) <= cutoff:
                continue
            amount = confirmed_cents(sale)
            sale_id = sale["id"]
            if not sale_id or (sale_id in sales and sales[sale_id] != amount):
                raise ValueError("Missing purchase ID or conflicting duplicate sale")
            sales[sale_id] = amount
    return sum(sales.values())


def save_total(config, total):
    config.update(raised_cents=total, reconciled_on=datetime.now(timezone.utc).date().isoformat())
    temp = CONFIG.with_suffix(".tmp")
    temp.write_text(json.dumps(config, indent=2) + "\n", encoding="utf-8")
    temp.replace(CONFIG)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", nargs="?", type=Path, help="Keep the Gumroad CSV outside the site repository")
    parser.add_argument("--product", action="append", help="Campaign product permalink for the CSV. Repeat for each product.")
    parser.add_argument("--api", action="store_true", help="Reconcile using the read-only Gumroad Sales API")
    args = parser.parse_args()
    config = json.loads(CONFIG.read_text(encoding="utf-8"))
    if args.api:
        if args.export or args.product:
            parser.error("--api uses the product and starting amount in crowdfunding.json")
        token = os.environ.get("GUMROAD_SALES_TOKEN")
        if not token:
            parser.error("GUMROAD_SALES_TOKEN is required")
        settings = config["gumroad_sales"]
        product_id = settings["product_id"]
        cutoff = datetime.fromisoformat(settings["after"]).astimezone(timezone.utc)
        manual = settings["manual_raised_cents"]
        if type(manual) is not int or manual < 0:
            parser.error("Expected a nonnegative manual funding amount in USD cents")
        total = manual + calculate_api(gumroad_pages(token, product_id, cutoff), product_id, cutoff)
        if config["raised_cents"] == total:
            print(f"Campaign total is current at ${total / 100:,.2f}")
            return
    else:
        if not args.export or not args.product:
            parser.error("provide a CSV export and --product, or select --api")
        with args.export.open(encoding="utf-8-sig", newline="") as export:
            total = calculate(export, set(args.product))
    save_total(config, total)
    print(f"Reconciled campaign sales to ${total / 100:,.2f}")


if __name__ == "__main__":
    main()
