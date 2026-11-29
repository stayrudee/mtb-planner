# Prywatne proxy heatmapy Stravy dla Outridera (Cloudflare Worker, za darmo)

Safari na iPadzie nie wysyła ciasteczek Stravy do innych stron, więc heatmapa nie załaduje się w Outriderze bezpośrednio.
Ten Worker pobiera kafle z **Twoimi** ciasteczkami Stravy i pozwala Outriderowi je pokazać oraz odczytać (Strava Slide).

> ⚠️ Regulamin Stravy pozwala używać heatmapy tylko w Stravie (i do rysowania OpenStreetMap). To rozwiązanie jest
> wyłącznie do Twojego prywatnego użytku, na Twoje ryzyko. Nie udostępniaj nikomu adresu proxy.

## 1. Worker (5 min, da się z iPada)
1. Załóż darmowe konto na **dash.cloudflare.com**.
2. **Workers & Pages → Create → Create Worker** → nazwa np. `heat` → **Deploy**.
3. **Edit code** → usuń wszystko → wklej plik [`strava-heatmap-worker.js`](strava-heatmap-worker.js) → **Deploy**.
4. **Settings → Variables and Secrets → Add** (typ *Secret*):
   - `TOKEN` – długi losowy ciąg znaków (np. 30 znaków), to Twoje „hasło” w adresie.
   - `STRAVA_COOKIES` – patrz punkt 2.

## 2. Ciasteczka Stravy (potrzebny komputer)
1. W Chrome na komputerze zaloguj się i otwórz **strava.com/maps/global-heatmap**.
2. **F12 → Network**, przybliż mapę, kliknij dowolne żądanie `content-a.strava.com/identified/globalheat/...`.
3. W **Request Headers** skopiuj całą wartość **Cookie** i wklej jako `STRAVA_COOKIES`.
4. (Opcjonalnie) **Application → Cookies → strava.com** → skopiuj wartość `_strava4_session` jako `STRAVA_SESSION`.
   Worker spróbuje wtedy sam odnawiać ciasteczka. Tego mechanizmu nie dało się przetestować – jeśli po ok. dobie
   kafle znikną, wklej nowe `STRAVA_COOKIES`.

## 3. Outrider
Panel → **Strava heatmap** → Source: **Your own proxy URL** → wpisz:

```
https://heat.<twoje-konto>.workers.dev/<TOKEN>/{sport}/{color}/{z}/{x}/{y}.png
```

Włącz **Show heatmap** (i ewentualnie drugą warstwę). Od tej chwili działa też **🧲 Strava Slide**.

Darmowy plan Workers to 100 000 zapytań dziennie; kafle są dodatkowo zapamiętywane na dobę.
