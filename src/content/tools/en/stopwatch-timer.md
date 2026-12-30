---
title: "Online Stopwatch, Countdown Timer & Pomodoro | FastKit"
description: "A stopwatch with laps, a countdown timer with presets and a configurable 25/5 Pomodoro timer, with alarm and notifications; accurate in background tabs."
h1: "Stopwatch & timer"
lead: "Time a run, a talk, the oven or a focused study session right in your browser — nothing to install."
faq:
  - q: "Does it slow down when I switch tabs?"
    a: "No. Time is measured from a start timestamp with performance.now() rather than counted tick by tick, so browser throttling of background tabs does not affect accuracy."
  - q: "Why didn’t I hear the alarm?"
    a: "Make sure the alarm option is on, press “Test sound” and check your volume. Browsers only allow audio after you click something on the page, so the alarm is prepared when you press Start."
  - q: "What is the Pomodoro technique?"
    a: "Work for 25 minutes, take a 5-minute break, and after four sessions take a longer 15–30 minute break. You can change every duration."
---

## How to use it

- **Stopwatch**: Start, record laps, pause, resume or reset; copy the lap table.
- **Timer**: set hours, minutes and seconds or pick a preset, then Start. When time is up you get a message, a beep and an optional browser notification.
- **Pomodoro**: start a focus session; breaks follow automatically and completed sessions are counted.

## Why it stays accurate

The stopwatch stores its start time and computes elapsed time as *now − start*; the timer stores its end time. The alarm is scheduled ahead with WebAudio. Keep the tab open and your device unmuted; if the computer sleeps the page may pause. Only your settings are remembered. Need to count days instead? Try the [date calculator](/en/date-calculator).
