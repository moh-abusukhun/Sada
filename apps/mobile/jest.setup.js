// Day rules depend on local time. Pin a zone that has daylight-saving changes
// so the 04:00 rollover is tested across them, whatever the machine's zone.
process.env.TZ = 'America/New_York';
