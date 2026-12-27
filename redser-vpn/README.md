# Redser VPN

Отдельное Android-приложение Redser VPN. Школьное приложение Redser остаётся отдельным проектом.

## Принцип проекта

**Redser VPN полностью бесплатный:** без подписок, платных тарифов, платных серверов, встроенных платежей и скрытых ограничений.

## Текущая версия

**0.7.0 — тестовая сборка каталога серверов.**

- Интерфейс Redser с утверждённой красной птичкой.
- Приложение загружает публичный JSON-каталог серверов по HTTPS из этого репозитория.
- Список можно обновить прямо из приложения; ошибки HTTP/сети показываются пользователю.
- Экран выбора и автоматический выбор используют только опубликованные записи с признаком доступности.
- Каталог пока пуст: проверенные серверы Redser ещё не развернуты.
- Подключение намеренно отключено, пока нет настоящих серверов и безопасно выдаваемых клиентских WireGuard-конфигураций.

## Важно о VPN-соединении

Каталог содержит только публичные метаданные серверов. В нём нельзя хранить приватные ключи, пароли или клиентские WireGuard-конфигурации. Для реального соединения нужны серверы, которыми Redser вправе пользоваться, и безопасный механизм выдачи клиентских конфигураций.

Успешная сборка APK не означает, что VPN-сервис уже работает. Подключение нужно будет проверить на реальном Android-устройстве после развёртывания серверов.

## План

1. Развернуть разрешённые серверы при участии владельца/взрослого, который может законно оформить и администрировать инфраструктуру.
2. Настроить защищённую выдачу конфигураций WireGuard.
3. Опубликовать только публичные метаданные серверов в `servers.json`.
4. Вернуть WireGuard backend и включить подключение только для настроенных серверов.
5. Проверить подключение и отключение на реальном Android-устройстве.

## Сборка

GitHub Actions собирает тестовый APK при изменениях в `redser-vpn/**` и публикует его как предварительный GitHub Release.

Постоянная ссылка на последний тестовый APK:
https://github.com/stepastorm15-dotcom/redser/releases/download/redser-vpn-latest/app-debug.apk


## WireGuard client (0.7.0)

The Android app now includes the WireGuard GoBackend flow: import a `.conf` file supplied by the authorized administrator of a VPN server, approve Android's VPN permission prompt, then connect or disconnect from the app. The configuration is parsed and held in memory for the current app session; do not share it in chat or commit it to this repository. This client feature does not provide VPN servers. The public server catalog remains empty until Redser's authorized server operator deploys and publishes real endpoints. A successful local build does not prove end-to-end VPN connectivity; test with an authorized server and verify traffic and DNS behavior.
