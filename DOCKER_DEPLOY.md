# Docker Image Deployment

Run these commands from the project root in PowerShell.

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
