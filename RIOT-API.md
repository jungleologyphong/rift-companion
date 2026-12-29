# Đối chiếu API Riot ngày 29/12/2026

[Danh mục Riot](https://developer.riotgames.com/apis) có 32 nhóm với 82 cặp phương thức và đường dẫn riêng biệt. Các dòng có chú thích tiếng Việt là 9 phương thức website sử dụng, đã kiểm tra qua luồng tra cứu tài khoản, trận đấu và bảng Thách Đấu. Các dòng còn lại chỉ được đối chiếu tài liệu. Quyền của khóa có thể khác nhau giữa các API.

Theo [tài liệu LoL](https://developer.riotgames.com/docs/lol), cần phân biệt máy chủ nền tảng và cụm khu vực. Xem [API nội bộ](API.md) để biết luồng chọn máy chủ. Bảng xếp hạng theo tướng của Rift tính từ dữ liệu đã thu thập.

## [account-v1](https://developer.riotgames.com/apis#account-v1)

- `GET /riot/account/v1/accounts/by-puuid/{puuid}` — Riot ID trên bảng Thách Đấu
- `GET /riot/account/v1/accounts/by-riot-id/{gameName}/{tagLine}` — Riot ID
- `GET /riot/account/v1/accounts/me`
- `GET /riot/account/v1/active-shards/by-game/{game}/by-puuid/{puuid}`
- `GET /riot/account/v1/region/by-game/{game}/by-puuid/{puuid}`

## [champion-mastery-v4](https://developer.riotgames.com/apis#champion-mastery-v4)

- `GET /lol/champion-mastery/v4/champion-masteries/by-puuid/{encryptedPUUID}` — Thông thạo
- `GET /lol/champion-mastery/v4/champion-masteries/by-puuid/{encryptedPUUID}/by-champion/{championId}`
- `GET /lol/champion-mastery/v4/champion-masteries/by-puuid/{encryptedPUUID}/top`
- `GET /lol/champion-mastery/v4/scores/by-puuid/{encryptedPUUID}`

## [champion-v3](https://developer.riotgames.com/apis#champion-v3)

- `GET /lol/platform/v3/champion-rotations`

## [clash-v1](https://developer.riotgames.com/apis#clash-v1)

- `GET /lol/clash/v1/players/by-puuid/{puuid}`
- `GET /lol/clash/v1/teams/{teamId}`
- `GET /lol/clash/v1/tournaments`
- `GET /lol/clash/v1/tournaments/by-team/{teamId}`
- `GET /lol/clash/v1/tournaments/{tournamentId}`

## [league-exp-v4](https://developer.riotgames.com/apis#league-exp-v4)

- `GET /lol/league-exp/v4/entries/{queue}/{tier}/{division}`

## [league-v4](https://developer.riotgames.com/apis#league-v4)

- `GET /lol/league/v4/challengerleagues/by-queue/{queue}` — Bảng Thách Đấu theo máy chủ
- `GET /lol/league/v4/entries/by-puuid/{encryptedPUUID}` — Hạng theo hàng chờ
- `GET /lol/league/v4/entries/{queue}/{tier}/{division}`
- `GET /lol/league/v4/grandmasterleagues/by-queue/{queue}`
- `GET /lol/league/v4/masterleagues/by-queue/{queue}`

## [lol-challenges-v1](https://developer.riotgames.com/apis#lol-challenges-v1)

- `GET /lol/challenges/v1/challenges/config`
- `GET /lol/challenges/v1/challenges/percentiles`
- `GET /lol/challenges/v1/challenges/{challengeId}/config`
- `GET /lol/challenges/v1/challenges/{challengeId}/leaderboards/by-level/{level}`
- `GET /lol/challenges/v1/challenges/{challengeId}/percentiles`
- `GET /lol/challenges/v1/player-data/{puuid}`

## [lol-rso-match-v1](https://developer.riotgames.com/apis#lol-rso-match-v1)

- `GET /lol/rso-match/v1/matches/ids`
- `GET /lol/rso-match/v1/matches/{matchId}`
- `GET /lol/rso-match/v1/matches/{matchId}/timeline`

## [lol-status-v4](https://developer.riotgames.com/apis#lol-status-v4)

- `GET /lol/status/v4/platform-data`

## [lor-deck-v1](https://developer.riotgames.com/apis#lor-deck-v1)

- `GET /lor/deck/v1/decks/me`
- `POST /lor/deck/v1/decks/me`

## [lor-inventory-v1](https://developer.riotgames.com/apis#lor-inventory-v1)

- `GET /lor/inventory/v1/cards/me`

## [lor-match-v1](https://developer.riotgames.com/apis#lor-match-v1)

- `GET /lor/match/v1/matches/by-puuid/{puuid}/ids`
- `GET /lor/match/v1/matches/{matchId}`

## [lor-ranked-v1](https://developer.riotgames.com/apis#lor-ranked-v1)

- `GET /lor/ranked/v1/leaderboards`

## [lor-status-v1](https://developer.riotgames.com/apis#lor-status-v1)

- `GET /lor/status/v1/platform-data`

## [match-v5](https://developer.riotgames.com/apis#match-v5)

- `GET /lol/match/v5/matches/by-puuid/{puuid}/ids` — Danh sách trận
- `GET /lol/match/v5/matches/replays`
- `GET /lol/match/v5/matches/{matchId}` — Chi tiết trận
- `GET /lol/match/v5/matches/{matchId}/timeline` — Diễn biến trận

## [riftbound-content-v1](https://developer.riotgames.com/apis#riftbound-content-v1)

- `GET /riftbound/content/v1/contents`

## [spectator-tft-v5](https://developer.riotgames.com/apis#spectator-tft-v5)

- `GET /lol/spectator/tft/v5/active-games/by-puuid/{encryptedPUUID}`

## [spectator-v5](https://developer.riotgames.com/apis#spectator-v5)

- `GET /lol/spectator/v5/active-games/by-summoner/{encryptedPUUID}`

## [summoner-v4](https://developer.riotgames.com/apis#summoner-v4)

- `GET /lol/summoner/v4/summoners/by-puuid/{encryptedPUUID}` — Hồ sơ
- `GET /lol/summoner/v4/summoners/me`

## [tft-league-v1](https://developer.riotgames.com/apis#tft-league-v1)

- `GET /tft/league/v1/by-puuid/{puuid}`
- `GET /tft/league/v1/challenger`
- `GET /tft/league/v1/entries/{tier}/{division}`
- `GET /tft/league/v1/grandmaster`
- `GET /tft/league/v1/master`
- `GET /tft/league/v1/rated-ladders/{queue}/top`

## [tft-match-v1](https://developer.riotgames.com/apis#tft-match-v1)

- `GET /tft/match/v1/matches/by-puuid/{puuid}/ids`
- `GET /tft/match/v1/matches/{matchId}`

## [tft-status-v1](https://developer.riotgames.com/apis#tft-status-v1)

- `GET /tft/status/v1/platform-data`

## [tft-summoner-v1](https://developer.riotgames.com/apis#tft-summoner-v1)

- `GET /tft/summoner/v1/summoners/by-puuid/{encryptedPUUID}`
- `GET /tft/summoner/v1/summoners/me`

## [tournament-stub-v5](https://developer.riotgames.com/apis#tournament-stub-v5)

- `POST /lol/tournament-stub/v5/codes`
- `GET /lol/tournament-stub/v5/codes/{tournamentCode}`
- `GET /lol/tournament-stub/v5/lobby-events/by-code/{tournamentCode}`
- `POST /lol/tournament-stub/v5/providers`
- `POST /lol/tournament-stub/v5/tournaments`

## [tournament-v5](https://developer.riotgames.com/apis#tournament-v5)

- `POST /lol/tournament/v5/codes`
- `GET /lol/tournament/v5/codes/{tournamentCode}`
- `PUT /lol/tournament/v5/codes/{tournamentCode}`
- `GET /lol/tournament/v5/games/by-code/{tournamentCode}`
- `GET /lol/tournament/v5/lobby-events/by-code/{tournamentCode}`
- `POST /lol/tournament/v5/providers`
- `POST /lol/tournament/v5/tournaments`

## [val-accolades-v1](https://developer.riotgames.com/apis#val-accolades-v1)

- `GET /val/accolades/v1/accolades`
- `GET /val/accolades/v1/players/{puuid}`

## [val-console-match-v1](https://developer.riotgames.com/apis#val-console-match-v1)

- `GET /val/match/console/v1/matches/{matchId}`
- `GET /val/match/console/v1/matchlists/by-puuid/{puuid}`
- `GET /val/match/console/v1/recent-matches/by-queue/{queue}`

## [val-console-ranked-v1](https://developer.riotgames.com/apis#val-console-ranked-v1)

- `GET /val/console/ranked/v1/leaderboards/by-act/{actId}`

## [val-content-v1](https://developer.riotgames.com/apis#val-content-v1)

- `GET /val/content/v1/contents`

## [val-match-v1](https://developer.riotgames.com/apis#val-match-v1)

- `GET /val/match/v1/matches/{matchId}`
- `GET /val/match/v1/matchlists/by-puuid/{puuid}`
- `GET /val/match/v1/recent-matches/by-queue/{queue}`

## [val-ranked-v1](https://developer.riotgames.com/apis#val-ranked-v1)

- `GET /val/ranked/v1/leaderboards/by-act/{actId}`

## [val-status-v1](https://developer.riotgames.com/apis#val-status-v1)

- `GET /val/status/v1/platform-data`
