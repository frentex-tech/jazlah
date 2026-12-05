#!/bin/sh
# Starts MinIO, then creates the production buckets and their access rules (safe to repeat).
set -eu
minio server /data --console-address :9001 &
pid=$!
until mc ready local >/dev/null 2>&1; do sleep 1; done
mc mb --ignore-existing local/jazla-public local/jazla-private
printf '%s' '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"AWS":["*"]},"Action":["s3:GetObject"],"Resource":["arn:aws:s3:::jazla-public/*"]}]}' > /tmp/public-read.json
mc anonymous set-json /tmp/public-read.json local/jazla-public
mc anonymous set none local/jazla-private
touch /tmp/buckets-ready
echo "minio: buckets ready"
wait $pid
