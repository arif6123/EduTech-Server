# Docker Image Deployment

Run these commands from the project root in PowerShell.

## Startup accounts

Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `PHONE` (admin phone), `STUDENT_EMAIL`,
`STUDENT_PASSWORD`, and `STUDENT_PHONE` in the backend `.env` for local runs
and in the backend service's environment settings on Render. Use distinct emails
for the two accounts. Docker applies migrations before the user seed runs.
Local `npm run dev` and `npm start` run the same seed and require a migrated database.
The seed creates accounts by email only when missing and preserves existing credentials.
You can run the account seed on its own with `npm run seed:users`.

## Build the image

Update `v3` to the next version for each release.

```powershell
docker build --platform linux/amd64 `
  -t arif1101/edutech-server:v3 `
  -t arif1101/edutech-server:latest `
  .
```

## Push to Docker Hub

```powershell
docker push arif1101/edutech-server:v3
docker push arif1101/edutech-server:latest
```

## Render image URL

Keep this URL configured in Render:

```text
docker.io/arif1101/edutech-server:latest
```

After pushing the images, trigger **Manual Deploy → Deploy latest reference** in Render unless a deploy hook is configured.
