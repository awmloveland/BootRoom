# Craft Football: App Store and Google Play listings

Bundle ID `com.inactra.craftfootball`, Apple team `V3D4KAUCT8`.

## Listing

- **Name:** Craft Football
- **Subtitle:** Run your weekly football game
- **Category:** Sports
- **Price:** Free, no in-app purchases
- **Support URL:** https://craft-football.com/support
- **Privacy policy URL:** https://craft-football.com/privacy
- **Keywords:** 5-a-side,football,teams,team picker,league,five a side,organiser,results

### Description

Run your weekly game in one place.

- Pick fair teams from who is playing, then send them to the group chat
- Record results, with league tables for every quarter and year
- Track player stats, form and club records
- See who still owes for the pitch
- Invite your players so they can follow along

Anyone can look at a league they have the link to. Running one needs a free account.

## Screenshots

6.9" iPhone: Home with teams set, team builder, full time, results, season table, fees.
Use a demo league, never a real one: results name real people.

## Privacy answers

Collected, linked to the user, used for app functionality only, no tracking:
name, email address, user ID, other user content (league names, results, notes, payments marked).

## Age rating

No mature content. Answer yes to user-generated content: league pages show names and notes that
organisers type. Reports go through "Report this league" (foot of Home, for everyone but the league's admins).

## Review notes (paste into App Store Connect)

- Sign in with the demo account: enter the demo email and a password field appears. Keep the
  address and password in App Store Connect only, never in this repository.
- The demo account organises a demo league, so every organiser screen is reachable.
- The app records who has paid for the pitch. It takes and moves no money.
- Account deletion: tap your initials, then your name, then Delete account.

## Before submitting

1. Create the demo account in Supabase with a password, set `EXPO_PUBLIC_REVIEW_EMAIL` in EAS,
   and fill a demo league with a few weeks of results.
2. Check universal links on a real phone: a league link, a shared result and an invite.
3. TestFlight with a real league for one full match week.

## Google Play

Package `com.inactra.craftfootball`. Name, description, category, price and privacy policy as above.

- **Short description:** Pick fair teams, record results and track stats for your weekly football game.
- **Upload format:** Android App Bundle, signed with our own upload key. Never the template's debug key,
  which is public.
- **Account deletion URL:** https://craft-football.com/support
- **Data safety:** the same four kinds of data as the privacy answers above, encrypted in transit, deletable
  on request, not shared for advertising.
- **App access:** give the demo account, as in the review notes.
- **Ads:** none. **Target audience:** 18 and over.
- **Graphics:** 512px icon, 1024 x 500 feature graphic, phone screenshots of the same pages as the iPhone.
- After the first upload, add Play's own signing key to the Android OAuth client, or Google log in fails for
  anyone who installs from Play.
