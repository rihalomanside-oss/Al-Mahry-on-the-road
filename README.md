VOICE CALL FIX V3

Replace these files in the project:
- server.js
- admin.html
- index.html

Then restart the Node.js server completely.

Expected server log when admin connects:
[VOICE ROLE REGISTERED] ... role: "admin", adminRoom: "voice-admins"

Expected server log when customer calls:
[VOICE REQUEST] ...
[VOICE INCOMING SENT DIRECT TO ADMINS] ...

Expected admin browser log:
[VOICE ADMIN INCOMING RECEIVED] ...
[VOICE ADMIN INCOMING] ...

The v3 change adds a dedicated Socket.IO room named voice-admins for admin call signaling, explicitly exposes window.socket, and adds receipt diagnostics.
