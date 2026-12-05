#!/bin/bash
# usage: get.sh URL name
cd /workspace/depenses-etat/data/fiscalite/sources
curl -sL --max-time 40 -A "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36" -o "$2" -w "%{http_code} %{size_download} $2\n" "$1"
