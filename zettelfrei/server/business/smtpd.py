import asyncio, json
from aiosmtpd.controller import Controller
from aiosmtpd.smtp import AuthResult
class H:
    async def handle_DATA(self, server, session, envelope):
        with open("/home/claude/biztest/sent.log","a") as f:
            f.write(json.dumps({"from":envelope.mail_from,"to":envelope.rcpt_tos,"data":envelope.content.decode("utf8","replace")})+"\n")
        return "250 OK"
def auth(server, session, envelope, mechanism, data):
    return AuthResult(success=True)
c = Controller(H(), hostname="127.0.0.1", port=1025, authenticator=auth, auth_require_tls=False)
c.start(); print("smtp up", flush=True)
asyncio.get_event_loop().run_forever()
