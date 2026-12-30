---
title: "Cron Expression Explainer – Next Run Times | FastKit"
description: "Turn 5-field cron expressions into plain English, validate the syntax and list the next 10 run times in any time zone. Free, runs in your browser."
h1: "Cron expression explainer"
lead: "Paste a crontab expression such as 30 8 * * 1-5 to see when it runs, check its syntax and preview the next 10 runs in your chosen time zone."
faq:
  - q: "What are the five cron fields?"
    a: "Minute (0–59), hour (0–23), day of month (1–31), month (1–12 or JAN–DEC) and day of week (0–7, where both 0 and 7 mean Sunday, or SUN–SAT)."
  - q: "Why does “0 0 13 * 5” also run on Fridays that are not the 13th?"
    a: "In crontab, when both day of month and day of week are restricted, the job runs when EITHER matches. To require both, add a check inside your script."
  - q: "Which time zone are run times shown in?"
    a: "You choose. Remember that cron on a server uses the server's time zone, often UTC, so pick that zone to see the real schedule."
  - q: "Are seconds or L, W, # supported?"
    a: "No. The tool follows standard 5-field Linux crontab syntax. 6–7 field Quartz or Spring expressions and L, W, # are reported as unsupported."
---

## How to use it

1. Type an expression into **Cron expression** or click a **Quick example**.
2. Read the explanation — `30 8 * * 1-5` means “At 08:30, on Monday through Friday”.
3. Check the per-field table with expanded values and allowed ranges.
4. Pick a **Time zone** to see the **Next 10 runs** with time remaining.

## Supported syntax

- `*` any value, `5` a value, `1,15` a list, `9-17` a range.
- `*/15` every 15, `0-30/10` every 10 within a range, `5/20` from 5 every 20.
- Month names `JAN`–`DEC` and weekday names `SUN`–`SAT`, any case.
- Shortcuts: `@yearly`, `@monthly`, `@weekly`, `@daily`, `@hourly`.

## Things to keep in mind

- In zones with daylight saving time, skipped local times are not listed; cron implementations differ here.
- Impossible dates such as February 31 never run; the tool says so if nothing is found within 9 years.
- Need to convert Unix timestamps? Use the [Unix timestamp converter](/en/unix-timestamp-converter).
