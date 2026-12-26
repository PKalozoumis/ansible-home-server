#!/usr/bin/env python3

import bcrypt
import sys

password = sys.stdin.buffer.read().rstrip(b"\n")
res = bcrypt.hashpw(password, bcrypt.gensalt(rounds=10, prefix=b"2b")).decode()
print(res.replace("$", "$$"))
