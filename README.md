# Crypto Withdraw - Тестовое задание

Производственная страница вывода средств на **Next.js 16 App Router**, **TypeScript**, **Zustand 5**, **Tailwind CSS v4** и **React Hook Form + Zod**.

**Demo:** [https://test-react-next-xi.vercel.app/withdraw](https://test-react-next-xi.vercel.app/withdraw)

---

## Быстрый старт

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # unit-тесты (Jest + MSW)
npm run test:e2e     # E2E-тесты (Playwright)
npm run test:ci      # unit-тесты с coverage
```

Откройте `/withdraw`, чтобы перейти к форме.

### Запуск через Docker (без локального Node.js)

```bash
docker compose up --build
```

После запуска откройте `http://localhost:3000/withdraw`.

### Запуск тестов через Docker

```bash
# Unit-тесты + coverage (Jest)
docker compose run --rm unit-tests

# E2E-тесты (Playwright)
docker compose run --rm e2e-tests
```

### Сценарий для проверяющего (только Docker, без локального Node.js)

Требование: установлен и запущен Docker Desktop.

```bash
# 1) Поднять приложение
docker compose up --build -d app

# 2) Проверить вручную в браузере
# http://localhost:3000/withdraw

# 3) Прогнать unit-тесты (Jest + coverage)
docker compose run --rm unit-tests

# 4) Прогнать e2e-тесты (Playwright)
docker compose run --rm e2e-tests

# 5) Остановить все контейнеры
docker compose down
```

---

## Архитектурные решения

### 1. BFF (Backend-for-Frontend) для авторизации

> **"Не хранить access token в localStorage"**

Клиент не получает access token напрямую. Все запросы идут в Route Handlers Next.js (`src/app/api/v1/`), которые выступают BFF-слоем:

```text
Браузер -> Route Handler Next.js -> Бэкенд
           (читает токен из       (добавляет Authorization header)
            httpOnly cookie)
```

**Реализация в production:**
- Провайдер авторизации (например, next-auth или iron-session) устанавливает сессионный cookie с флагами `httpOnly; Secure; SameSite=Strict`.
- BFF-обработчик читает `getServerSession()` / `getIronSession()`, извлекает access token и проксирует запрос к upstream API.
- Токен не сериализуется в тело ответа и не отдается в клиентские заголовки.
- В этом проекте BFF-эндпоинты эмулируют backend, чтобы приложение запускалось автономно.

---

### 2. Жизненный цикл idempotency key

Новый `idempotency_key` (UUIDv4) создается один раз на попытку вывода, при первом `submit()`, и сохраняется в Zustand store.

- При **retry** (`retry()`) используется тот же ключ.
- При **reset** ключ очищается, и следующая отправка создаст новый.

```text
submit() -> create key K -> POST /withdrawals {idempotency_key: K}
  ^ network error
retry()  -> reuse key K  -> POST /withdrawals {idempotency_key: K}  <- безопасно
reset()  -> key = null   -> следующий submit() создаст новый ключ
```

---

### 3. Машина состояний (Zustand + persist)

Store реализует явную схему `idle -> loading -> success | error`:

```text
idle --submit()--> loading --ok--> success
                      |
                      +--error--> error --retry()--> loading
                                    |
                                    +--reset()--> idle
```

- Одновременно возможен только один запрос (`loading` guard в `submit()`).
- `_pendingPayload` хранится в store, поэтому `retry()` может повторить исходные данные без повторного ввода.
- Persist реализован через Zustand `persist` и `sessionStorage`. После перезагрузки восстанавливается последнее `success/error` состояние, если ему меньше 5 минут. `loading` не сохраняется.

---

### 4. Валидация формы

Используется React Hook Form + Zod с `mode: "onChange"`.

- Кнопка submit отключена, пока `isValid === false`.
- При `status === "loading"` кнопка отключена и показывает индикатор загрузки.
- `noValidate` выключает браузерную валидацию, чтобы показывались только ошибки Zod.

---

### 5. UX ошибок

| HTTP статус | Сообщение пользователю | Можно повторить |
|-------------|-------------------------|-----------------|
| 409 Conflict | "A withdrawal with this reference already exists." | Нет |
| 5xx Server Error | "Server error. Please try again in a moment." | Да |
| Ошибка сети | "Network error. Check your connection and retry -- your data is preserved." | Да |

При сетевых ошибках показывается кнопка **Retry**. Для неретрабельных ошибок показывается только **Start over** (форма сбрасывается и получает новый idempotency key).

---

### 6. Оптимизации производительности

- **Атомарные селекторы Zustand:** компоненты подписываются только на нужный срез (`(s) => s.status`, `(s) => s.withdrawal`).
- **`useCallback`** для submit-обработчика, чтобы не создавать функцию заново при каждом рендере.
- **`memo`** для компонента `Row` в success-экране.
- **Схемы и конфигурации** объявлены на уровне модуля, а не внутри компонентов.

---

### 7. Чеклист безопасности

| Требование | Реализация |
|---|---|
| Нет `dangerouslySetInnerHTML` | Все строки рендерятся как текстовые узлы |
| Нет токена в `localStorage` | BFF-паттерн, токен только в `httpOnly` cookie |
| XSS через поле destination | React экранирует строковые интерполяции JSX |
| Защита от двойной отправки | Guard в store (`if status === "loading" return`) и disabled-кнопка |
| Идемпотентный POST | На каждую отправку передается `idempotency_key` |

---

## Структура проекта

```text
src/
+-- app/
|   +-- api/v1/withdrawals/        # BFF route handlers (POST, GET /:id)
|   +-- withdraw/page.tsx          # Server Component shell
|   +-- layout.tsx
|   +-- globals.css                # Tailwind v4 theme (@theme, @utility)
+-- components/
|   +-- ui/                        # Button, Input, Checkbox
|   +-- withdraw/                  # WithdrawPage, WithdrawForm, Success, Error
+-- store/
|   +-- withdraw-store.ts          # Zustand machine + persist middleware
+-- lib/
|   +-- api-client.ts              # fetch wrapper with typed errors
|   +-- idempotency.ts             # UUID key generator
|   +-- mock-db.ts                 # in-memory store для mock API
+-- types/
|   +-- withdrawal.ts              # общие TypeScript-типы
+-- mocks/
|   +-- handlers.ts                # MSW handlers
|   +-- server.ts                  # MSW node server для тестов
e2e/
+-- withdraw.spec.ts               # Playwright E2E tests
```

---

## Тесты

### Unit-тесты (Jest + MSW)

```bash
npm test
```

| Тест | Что проверяет |
|---|---|
| Happy path | Submit формы -> 201 -> success view с данными вывода |
| API error (500) | Error view с понятным сообщением |
| API error (409) | Сообщение о конфликте, без кнопки Retry |
| Double submit | Кнопка отключена во время loading, store блокирует параллельные submit |
| Retry with same key | После network error повтор использует тот же `idempotency_key` |
| Network error | Показывает сообщение об ошибке сети с кнопкой Retry |
| Reset after success | «Make another withdrawal» возвращает к форме, store сбрасывается |
| Empty fields disabled | Кнопка submit отключена при пустых полях |
| Invalid amount | Валидация показывает ошибку для amount = 0 |
| Start over from error | «Start over» из error-состояния сбрасывает store в idle |

### E2E-тесты (Playwright)

```bash
npm run test:e2e
```

| Тест | Что проверяет |
|---|---|
| Full happy path | Заполнение формы -> submit -> success -> start over |
| Form validation | Submit недоступен, пока форма невалидна |
| Persistence after reload | Success-состояние сохраняется после перезагрузки (sessionStorage, TTL 5 минут) |
| Pending status badge | Success view показывает бейдж «Pending» и правильный destination |
| All withdrawal details | Success view содержит все строки (ID, Amount, Destination, Status, Created) |
| Reset to empty form | «Make another withdrawal» возвращает пустую форму |
| Zero amount validation | Валидация показывает ошибку для amount = 0 |
| Negative amount validation | Валидация показывает ошибку для отрицательного amount |
| Checkbox toggle | Submit отключён без чекбокса, включается/выключается при toggle |
| Page structure | Заголовок, описание и ссылка «Back» видны на странице |
