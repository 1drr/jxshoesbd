#!/usr/bin/env python3
"""Seed the R2 bucket with product images from public/img/products/.

All credentials come from environment variables (never hardcoded):
  R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_S3_ENDPOINT, R2_BUCKET

Usage:
  python3 seed-r2-remote.py --dry-run   # print plan only, no credentials needed
  python3 seed-r2-remote.py             # upload, then count objects in bucket
"""

import argparse
import mimetypes
import os
import sys
from pathlib import Path

import boto3
from botocore.client import Config
from botocore.exceptions import ClientError

CONTENT_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".avif": "image/avif",
}

CACHE_CONTROL = "public, max-age=31536000, immutable"

REPO_ROOT = Path(__file__).resolve().parent.parent
PRODUCTS_DIR = REPO_ROOT / "public" / "img" / "products"

REQUIRED_ENV = ("R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_S3_ENDPOINT", "R2_BUCKET")


def collect_plan():
    """Return sorted list of (key, local_path, content_type) for all image files."""
    if not PRODUCTS_DIR.is_dir():
        sys.exit(f"ERROR: products dir not found: {PRODUCTS_DIR}")
    plan = []
    for path in sorted(PRODUCTS_DIR.iterdir()):
        if not path.is_file():
            continue
        ext = path.suffix.lower()
        ctype = CONTENT_TYPES.get(ext)
        if ctype is None:
            ctype = mimetypes.types_map.get(ext)
            if ctype is None:
                print(f"SKIP (unknown type): {path.name}")
                continue
        plan.append((path.name, path, ctype))
    return plan


def main():
    parser = argparse.ArgumentParser(description="Seed R2 bucket with product images.")
    parser.add_argument("--dry-run", action="store_true",
                        help="Print the plan (count + sample keys) without uploading and without needing credentials.")
    args = parser.parse_args()

    plan = collect_plan()
    total_bytes = sum(p.stat().st_size for _, p, _ in plan)

    print(f"Products dir : {PRODUCTS_DIR}")
    print(f"Files planned: {len(plan)}  ({total_bytes / 1024 / 1024:.2f} MiB)")
    ext_counts = {}
    for _, _, ctype in plan:
        ext_counts[ctype] = ext_counts.get(ctype, 0) + 1
    for ctype, n in sorted(ext_counts.items()):
        print(f"  {ctype}: {n}")
    print("Sample keys:")
    for key, _, ctype in plan[:5]:
        print(f"  {key}  ->  {ctype}")
    if len(plan) > 5:
        print(f"  ... and {len(plan) - 5} more")

    if args.dry_run:
        print("DRY RUN: no upload performed, no credentials used.")
        return

    missing = [k for k in REQUIRED_ENV if not os.environ.get(k)]
    if missing:
        sys.exit(f"ERROR: missing required env vars: {', '.join(missing)}")

    bucket = os.environ["R2_BUCKET"]
    s3 = boto3.client(
        "s3",
        endpoint_url=os.environ["R2_S3_ENDPOINT"],
        aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
        aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
        region_name="auto",
        config=Config(signature_version="s3v4"),
    )

    # Sanity check: bucket reachable and credentials valid.
    s3.head_bucket(Bucket=bucket)
    print(f"Connected to bucket: {bucket}")

    uploaded = 0
    failed = []
    for key, path, ctype in plan:
        try:
            s3.put_object(
                Bucket=bucket,
                Key=key,
                Body=path.read_bytes(),
                ContentType=ctype,
                CacheControl=CACHE_CONTROL,
            )
            uploaded += 1
        except (ClientError, OSError) as exc:
            failed.append((key, str(exc)))
            print(f"FAILED: {key}: {exc}")

    print(f"Uploaded {uploaded}/{len(plan)} objects.")
    if failed:
        sys.exit(f"ERROR: {len(failed)} uploads failed.")

    # Paginated count of ALL objects currently in the bucket.
    counted = 0
    paginator = s3.get_paginator("list_objects_v2")
    for page in paginator.paginate(Bucket=bucket):
        counted += page.get("KeyCount", 0)
    print(f"Bucket '{bucket}' now contains {counted} objects (ListObjectsV2, paginated).")


if __name__ == "__main__":
    main()
