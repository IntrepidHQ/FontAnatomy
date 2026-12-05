#!/usr/bin/env python3
"""Merge Craydl variable masters into CFF2 variable OTFs using fontTools.varLib."""
import json
import os
import sys
from fontTools.designspaceLib import AxisDescriptor, DesignSpaceDocument, SourceDescriptor
from fontTools.varLib import build

manifest_path = sys.argv[1]
manifest = json.load(open(manifest_path))
out_dir = manifest['output']
os.makedirs(out_dir, exist_ok=True)

for family in manifest['families']:
    doc = DesignSpaceDocument()
    for axis in family['axes']:
        item = AxisDescriptor()
        item.name = axis['name']
        item.tag = axis['tag']
        item.minimum = axis['min']
        item.default = axis['default']
        item.maximum = axis['max']
        doc.addAxis(item)
    for source in family['locations']:
        item = SourceDescriptor()
        item.name = source['name']
        item.path = source['path']
        item.location = source['location']
        doc.addSource(item)
    variable, _, _ = build(doc)
    out = os.path.join(out_dir, f"Craydl-{family['id'][0].upper()}{family['id'][1:]}-Variable.otf")
    variable.save(out)
    print('built', out, os.path.getsize(out))
