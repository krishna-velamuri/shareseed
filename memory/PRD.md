# ShareSeed — Product Requirements

## Original Problem Statement
Create a web app called **ShareSeed**: users can donate or share different types of seeds (vegetable, flower, fruit, etc.) and other users can request seeds. Encourage native seed varieties. Seed listings show user details (name, place, type, variety). Show donor/requester profile info. Mobile-first. Auth via mobile OTP. Show monthly top 10 contributors. Add donate page (UPI QR + deep link to 9071315222).

## User Choices (from ask_human)
- OTP provider: Mock OTP (dev/demo mode — OTP returned in API response)
- Country/format: India-first (+91), international format supported
- Seed image uploads: yes (Emergent object storage)
- Donation page: static UPI QR + deep link (no payment tracking)
- Design theme: chosen by design_agent → Organic & Earthy (Spectral + Karla, bone/forest/terracotta)

## Architecture
- **Backend**: FastAPI + MongoDB (Motor). JWT auth. Emergent object storage for images.
- **Frontend**: React 19 + React Router 7. Shadcn UI. Sonner toast. Karla + Spectral fonts.
- Mobile-first: bottom nav on mobile, top nav on desktop.

## Personas
- **Seed Keeper (Donor)**: shares seeds — motivated by preservation and community.
- **Requester**: looks for specific varieties (native, heirloom, rare).
- **Contributor/Champion**: top-10 leaderboard motivates repeat sharing.
- **Donor to project**: contributes via UPI.

## Implemented (2026-02)
- Mobile OTP auth (mock) with international phone selector (+91 default)
- User profile (name, place, bio) editable
- Seed listings CRUD: donate/share/sell, seed_type (vegetable, flower, fruit, herb, grain, other), variety, quantity, price, is_native, is_rare, location, image upload, description
- Seed requests CRUD
- Filters + search on feed and requests
- Listing/Request detail pages with contact-donor dialog → in-app messages
- Inbox
- User public profile page
- Monthly leaderboard (top 10, native x2 rare x3 weighted)
- Donate page: dynamic UPI QR + amount chips + deep-link to `9071315222@upi`
- About/Mission page
- Home stats
- Layout with bottom nav (mobile) + top nav (desktop) using shadcn dropdown-menu, dialog, tabs, select, switch, input-otp

## Backlog / Next
- **P0**: SMS provider integration (Twilio) — currently mock OTP for demo
- **P1**: Rate-limit OTP endpoint, refresh tokens, block bots
- **P1**: Add pagination + infinite scroll on Feed
- **P2**: In-app chat threads (currently one-way messages)
- **P2**: Seed bank map view / geolocation search
- **P2**: Push notifications for messages
- **P2**: Badge system (Native Guardian, Rare Rescuer)
- **P2**: Seed catalog / knowledge base for each variety
- **P2**: Trust/verification signals on user profiles
