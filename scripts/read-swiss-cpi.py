#!/usr/bin/env python3
"""Read the Swiss CPI total index from the FSO LIK workbook (xlsx/xls).

Prints a JSON array of {"period": "YYYY-MM", "value": number} for the
all-items monthly index. Uses only the Python standard library.
"""

import json
import sys
import zipfile
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
EXCEL_EPOCH = datetime(1899, 12, 30)


def load_strings(archive):
    root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
    strings = []
    for item in root.iter(NS + "si"):
        strings.append("".join((node.text or "") for node in item.iter(NS + "t")))
    return strings


def column_index(ref):
    letters = ""
    for char in ref:
        if char.isalpha():
            letters += char
        else:
            break
    index = 0
    for char in letters:
        index = index * 26 + ord(char) - 64
    return index


def cell_value(cell, strings):
    node = cell.find(NS + "v")
    if node is None or node.text is None:
        return None
    if cell.attrib.get("t") == "s":
        return strings[int(node.text)]
    try:
        return float(node.text)
    except ValueError:
        return node.text


def sheet_rows(archive, strings, sheet_path):
    root = ET.fromstring(archive.read(sheet_path))
    rows = {}
    for row in root.iter(NS + "row"):
        values = {}
        for cell in row.findall(NS + "c"):
            values[column_index(cell.attrib["r"])] = cell_value(cell, strings)
        rows[int(row.attrib["r"])] = values
    return rows


def main():
    archive = zipfile.ZipFile(sys.argv[1])
    strings = load_strings(archive)
    rows = sheet_rows(archive, strings, "xl/worksheets/sheet1.xml")

    header_row = None
    for row_number, cells in rows.items():
        date_count = sum(1 for value in cells.values() if isinstance(value, float) and value > 20000)
        if date_count > 50:
            header_row = row_number
            break
    if header_row is None:
        raise SystemExit("Swiss workbook has no monthly date header")

    total_row = None
    for row_number in sorted(rows):
        if row_number <= header_row:
            continue
        values = list(rows[row_number].values())
        if "Total" in values and ("100_100" in values or 100 in values or 100.0 in values):
            total_row = row_number
            break
    if total_row is None:
        raise SystemExit("Swiss workbook has no all-items Total row")

    points = []
    for column, header in sorted(rows[header_row].items()):
        if not isinstance(header, float) or header <= 20000:
            continue
        value = rows[total_row].get(column)
        if not isinstance(value, float):
            continue
        month = EXCEL_EPOCH + timedelta(days=int(header))
        points.append({"period": month.strftime("%Y-%m"), "value": value})

    json.dump(points, sys.stdout)


if __name__ == "__main__":
    main()
