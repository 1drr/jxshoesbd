#!/usr/bin/env python3
"""
r2-prune.py — delete objects from the R2 bucket that are NOT part of the
repo's committed image set (public/img/products/). Used to remove orphaned
verification uploads after prod-verify runs. Credentials via env only.

Usage: R2_ACCESS_KEY_ID=… R2_SECRET_ACCESS_KEY=… R2_S3_ENDPOINT=… R2_BUCKET=… \
       python3 r2-prune.py [--apply]
Without --apply it only lists what would be deleted.
"""
import os, sys
import boto3

REPO_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "img", "products")
KEEP = set(os.listdir(REPO_DIR))

s3 = boto3.client("s3",
    endpoint_url=os.environ["R2_S3_ENDPOINT"],
    aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
    aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"])
bucket = os.environ["R2_BUCKET"]

keys = []
paginator = s3.get_paginator("list_objects_v2")
for page in paginator.paginate(Bucket=bucket):
    keys += [o["Key"] for o in page.get("Contents", [])]

orphans = [k for k in keys if k not in KEEP]
print(f"bucket objects: {len(keys)} | repo set: {len(KEEP)} | orphans: {len(orphans)}")
for k in orphans:
    print("  orphan:", k)
if orphans and "--apply" in sys.argv:
    for k in orphans:
        s3.delete_object(Bucket=bucket, Key=k)
    print(f"deleted {len(orphans)} orphan(s) — bucket now {len(keys) - len(orphans)} objects")
else:
    print("dry-run: pass --apply to delete")
