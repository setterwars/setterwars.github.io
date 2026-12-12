# Портфолио Салавата Зайнулина

Одностраничный адаптивный сайт на HTML, CSS и JavaScript. Содержимое основано на `Резюме.docx` и репозиториях GitHub.

## Запуск

Откройте `index.html` в браузере или запустите локальный сервер:

```bash
python3 -m http.server 4173
```

После этого сайт доступен по адресу <http://localhost:4173/>. Сборка и установка зависимостей не требуются.

## Публикация на GitHub Pages

Репозиторий `setterwars/setterwars.github.io` публикуется по адресу <https://setterwars.github.io/>. Workflow `.github/workflows/deploy.yml` автоматически выкладывает сайт при каждом push в `main`. В опубликованный артефакт попадают только `index.html`, `styles.css`, `script.js`, `favicon.svg` и PNG-иллюстрации: личное резюме не загружается.

1. На GitHub создайте **публичный** репозиторий `setterwars.github.io` без автоматического README и `.gitignore`.
2. Из папки проекта отправьте уже подготовленный коммит:

   ```bash
   git remote add origin https://github.com/setterwars/setterwars.github.io.git
   git push -u origin main
   ```

3. В настройках репозитория откройте **Settings → Pages** и выберите **Build and deployment → Source: GitHub Actions**. Если GitHub уже установил этот источник автоматически, менять ничего не нужно.
4. Дождитесь завершения workflow **Deploy portfolio to GitHub Pages** во вкладке **Actions** и откройте <https://setterwars.github.io/>.

Шрифты загружаются из Google Fonts; при недоступности используются системные альтернативы.
