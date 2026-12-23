# FrameFit pilot protocol

Goal: find out, in one shop day, whether FrameFit is good enough to put in front of customers.

## Before the day (maker, about 1 hour)

Self-test with `?debug` added to the address (shows frames per second in the corner).

| Check | How | Pass |
|---|---|---|
| 10 different faces | Include glasses wearers, beards, different skin tones, hair over forehead | Frames sit on the face and stay put in at least 9 of 10 |
| 5 lighting setups | Window behind, window side, shop ceiling lights, dim, mixed | Face found within 3 s in at least 4 of 5 |
| Speed | Tablet in the shop, `?debug` open, try on for 2 minutes | At least 30 fps |
| Offline | Open once on wifi, then switch the tablet to airplane mode and reload | App starts, camera and try-on still work |
| Sleep | Leave a session open for 10 minutes without touching | Screen stays on |
| Face shape | Scan 10 people, compare with what an optician says by eye | Staff agree with the suggestion (or its second choice) for at least 7 of 10 |

## Pilot day plan

1. Install: open the address on the tablet, use "Add to Home Screen" so it runs fullscreen. Open it once on wifi and wait for it to load fully.
2. Put the privacy notice (below) at the counter.
3. A staff member runs every try-on; the customer watches the screen.
4. After each customer, tap New customer, so nothing carries over.
5. At closing, fill in the record sheet.

## What to record

Per customer (one line each): time, face shape suggested, shape the staff chose (if different), frame tried, did the frame sit right (yes / no / drifted), fps if below 30, customer reaction in a few words, bought or reserved (yes / no).

Per day: times the app stalled or restarted, camera trouble, wifi drops and whether the app kept working, anything staff wished the app did.

## Go / no-go

Go if all of these hold:
- At least 80% of try-ons had a frame that stayed in place.
- Staff changed the face shape in no more than 3 of 10 customers.
- No crash or blank screen during the day; wifi drops did not stop it.
- At least 30 fps on the shop tablet.
- Staff say they would use it again.

No-go (fix first) if frames drift on many faces, the camera fails to start, or staff needed help from the maker more than twice.

## Privacy notice for the counter

> This mirror shows glasses on your face using the tablet camera. The picture stays on this tablet. It is not recorded, sent anywhere or kept. If you ask us to take a photo to compare frames, it is deleted when we tap "New customer".

(Accurate for the current app: video is processed on the device only, and snapshots live in memory until the session is reset. Re-check this text if the app ever starts saving or uploading anything.)
