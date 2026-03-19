# RTC Deployment

This project now exposes client-side RTC configuration from the backend at `/api/platform/config`.

Use this folder when moving from small-room mesh calls to internet-facing deployments:

1. Run a TURN server so browsers behind restrictive NATs can relay media.
2. Set `RTC_MODE=sfu` and point `RTC_SFU_URL` to your media server when you introduce an SFU.
3. Keep `RTC_SIGNAL_URL` pointed at the Spring websocket endpoint for room signaling and control events.

## Environment

Copy `.env.example` to `.env` and update the values:

- `APP_BASE_URL`
- `RTC_SIGNAL_URL`
- `RTC_TURN_ENABLED`
- `RTC_ICE_URL_1`
- `RTC_ICE_USERNAME_1`
- `RTC_ICE_CREDENTIAL_1`
- `RTC_SFU_URL`

## Notes

- The current frontend remains peer-to-peer mesh for live media.
- The new configuration path makes the frontend TURN-aware and SFU-ready.
- To reach true large-room behavior, pair this app with a dedicated SFU such as LiveKit, Janus, Jitsi Videobridge, or mediasoup infrastructure.
