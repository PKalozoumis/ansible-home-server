#!/usr/bin/env bash

curl -s https://api.github.com/meta | jq -r '"github.com "+.ssh_keys[]'