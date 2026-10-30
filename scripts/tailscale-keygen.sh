#!/usr/bin/env bash

set -euo pipefail

case $1 in
        auth)
                TS_API_CLIENT_ID="$TS_AUTH_ID" TS_API_CLIENT_SECRET="$TS_AUTH_SECRET" \
                /usr/local/go/bin/go run tailscale.com/cmd/get-authkey@latest -tags tag:ansible-test |

                grep -E '^tskey-auth-[[:alnum:]]+-[[:alnum:]]+$'
        ;;

        device)
                curl -sS -X POST \
                    -d "client_id=$TS_DEVICE_ID" \
                    -d "client_secret=$TS_DEVICE_SECRET" \
                    https://api.tailscale.com/api/v2/oauth/token | jq -r .access_token 
        ;;
esac