#!/usr/bin/env bash

if [ -z "$1" ]
then
    echo "Give arguments"
    echo "Example: email=1 password=1 username=1"
    exit
fi

ANSIBLE_LIBRARY=./library ansible -i inventory.ini -m create_forgejo_user -a "$1" server_vm