---
title: "Unix Timestamp Converter – Epoch to Date & Back | FastKit"
description: "Convert Unix timestamps (seconds or milliseconds) to dates and back, with unit auto-detect, any time zone and ISO 8601 output. Live current timestamp."
h1: "Unix timestamp converter"
lead: "Turn a timestamp into a readable date in any time zone, or a date back into a timestamp. A live clock shows the current Unix time."
faq:
  - q: "What is a Unix timestamp?"
    a: "The number of seconds elapsed since 00:00:00 UTC on 1 January 1970. Many systems, databases and APIs store time this way because it does not depend on time zones."
  - q: "How do I know whether it is in seconds or milliseconds?"
    a: "The tool detects it from the number of digits: about 10 digits means seconds, 13 means milliseconds, longer means microseconds or nanoseconds. You can also pick the unit manually."
  - q: "Why does the same timestamp show different times?"
    a: "A timestamp is one instant worldwide; the displayed clock time depends on the time zone. Midnight UTC is 7 a.m. in Vietnam, for example. Check the Time zone setting."
---

## How to use it

1. The **Current timestamp** at the top (seconds and milliseconds) updates live and can be copied.
2. Choose a **Time zone** — Asia/Ho_Chi_Minh by default, plus common zones and your device’s zone.
3. In **Timestamp → Date**, paste a timestamp. Leave the unit on **Auto-detect** or pick seconds, milliseconds, microseconds or nanoseconds. You get a readable date, ISO 8601 in the selected zone, ISO 8601 in UTC, and the time relative to now.
4. In **Date → Timestamp**, pick a date and time (in the selected zone) or click **Use current time**.

## About ISO 8601

ISO 8601 writes time as `2026-12-07T09:30:00+07:00`: date, time and offset from UTC. It is the safest format for exchanging times between systems because day and month can never be confused.

## Things to keep in mind

- JavaScript counts milliseconds while PHP, MySQL and Linux usually count seconds — mixing them up gives 1970 or a date far in the future.
- Negative timestamps are moments before 1970.
- Scheduling recurring jobs? See the [cron expression explainer](/en/cron-expression-explainer).
