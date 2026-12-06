#!/bin/bash
# frische Demo-Daten, dann Aufnahme für eine Sprache
L=$1
pkill -f "uvicorn app.main"; pkill -f pymap; sleep 1
cd /home/claude/biztest && (nohup pymap --port 1143 --no-tls dict --demo-user murat@example.test --demo-password testpass > /home/claude/vid/imap.log 2>&1 &)
cd /home/claude/srv && rm -rf /home/claude/vid/data && mkdir /home/claude/vid/data
(DATA_DIR=/home/claude/vid/data MAIL_TEST=1 AI_PROVIDER=mock SECURE_COOKIE=0 ADMIN_EMAILS=murat@example.test MAIL_SECRET=xyz nohup uvicorn app.main:app --port 8090 > /home/claude/vid/srv.log 2>&1 &)
sleep 4; cd /home/claude/vid && python3 seed_biz.py > /dev/null 2>&1 && timeout 280 python3 cap_biz.py $L 2>&1 | tail -1 | cut -c1-40
