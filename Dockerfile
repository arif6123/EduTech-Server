FROM node:20-alpine

WORKDIR /app

# ডিপেনডেন্সি এবং Prisma স্কিমা কপি
COPY package*.json ./
COPY prisma ./prisma/

# ডিপেনডেন্সি ইন্সটল এবং Prisma ক্লায়েন্ট তৈরি
RUN npm ci
RUN npx prisma generate --schema prisma/schema

# সোর্স কোড কপি করে TypeScript বিল্ড করা
COPY . .
RUN npm run build

EXPOSE 5000

# ডাটাবেজ মাইগ্রেশন চেক ও কম্পাইল করা সার্ভার রান
CMD ["sh", "-c", "npx prisma migrate deploy --schema prisma/schema && node prisma/seedUsers.js && node dist/server.js"]
