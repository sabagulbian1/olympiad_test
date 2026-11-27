# ოლიმპიადის პლატფორმა — დაყენების სახელმძღვანელო

⚠️ კოდი ჯერ არ არის გატესტილი თქვენს Firebase პროექტზე. გაუშვით ბოლოს მოცემული ტესტები.
**ხელით (თქვენ)** = ❗ · **უკვე კოდშია** = ✅

## 1. Firebase პროექტი ❗
1. console.firebase.google.com → „Add project“ → სახელი → შექმნა.
2. **Upgrade → Blaze (pay-as-you-go)** — Cloud Functions-ს სჭირდება (მცირე მოხმარება პრაქტიკულად უფასოა).

## 2. Authentication ❗
Build → Authentication → Get started → Sign-in method → **Email/Password** ჩართეთ.
✅ ელფოსტის დადასტურება და პაროლის აღდგენა კოდშია (წერილებს Firebase აგზავნის; ტექსტი Authentication → Templates-ში შეგიძლიათ შეცვალოთ).

## 3. Firestore ❗
Build → Firestore Database → Create → **Production mode** → რეგიონი europe-west (ან eur3).

## 4. Web აპლიკაცია და კონფიგურაცია ❗
Project settings (⚙️) → Your apps → `</>` → სახელი → Register. დააკოპირეთ `firebaseConfig` მნიშვნელობები **public/js/firebase-config.js**-ში (apiKey, authDomain, projectId, appId). ეს გასაღები საჯაროა — ეს ნორმალურია, დაცვას წესები უზრუნველყოფს.

## 5. ინსტრუმენტები ❗
დააინსტალირეთ Node.js 20 (nodejs.org), შემდეგ ტერმინალში:
```
npm install -g firebase-tools
firebase login
firebase use --add        # აირჩიეთ თქვენი პროექტი
cd functions && npm install && cd ..
```

## 6. ელფოსტა — Brevo ❗
1. brevo.com → უფასო ანგარიში.
2. Senders & IP → **Senders → Add a sender**: თქვენი Gmail მისამართი → Brevo გამოგიგზავნით დადასტურების წერილს → დაადასტურეთ.
3. შენიშვნა: Gmail მისამართიდან გაგზავნილი წერილები შეიძლება სპამში მოხვდეს. უკეთესია საკუთარი დომენის მისამართი (მაგ. info@თქვენიდომენი.ge) + Brevo-ში Domain authentication (DKIM/DMARC).
4. SMTP & API → **API Keys → Generate** (v3 key).
5. გასაღები შეინახეთ უსაფრთხოდ (არასდროს ჩასვათ კოდში):
```
firebase functions:secrets:set BREVO_API_KEY
```
6. `functions/.env` ფაილი შექმენით: `SENDER_EMAIL=თქვენი-დადასტურებული@მისამართი`

თუ ეს არ გაკეთდა, ადმინ პანელი აჩვენებს შეცდომას და წერილი არ გაიგზავნება.

## 7. Deploy ❗
```
firebase deploy
```
(აქვეყნებს Hosting-ს, Firestore წესებს და Functions-ს.) მისამართი გამოჩნდება ტერმინალში.

## 8. ადმინისტრატორის შექმნა ❗
1. საიტზე დარეგისტრირდით ადმინისტრატორის ელფოსტით და დაადასტურეთ ის.
2. Project settings → Service accounts → Generate new private key (JSON). **არ გაუზიაროთ არავის და არ ატვირთოთ საჯაროდ.**
3. ტერმინალში:
```
cd functions
set GOOGLE_APPLICATION_CREDENTIALS=გზა\key.json      (Mac/Linux: export ...)
node set-admin.js admin@თქვენი.ge
```
4. გამოდით და ხელახლა შედით — გამოჩნდება „ადმინისტრატორი“. ადმინისტრატორის რეგისტრაცია საჯაროდ არ არსებობს; როლი მხოლოდ სერვერის custom claim-ია. წაშალეთ key.json.

## 9. პირველი მონაცემები (ადმინ პანელში) ❗
ოლიმპიადის ინფორმაცია → რეგიონები → ცენტრები (ტევადობა, თარიღი) → ჩართეთ „რეგისტრაცია ღიაა“.

## 10. ტესტი ❗
- ახალი მონაწილე: რეგისტრაცია → ელფოსტის დადასტურება → პროფილი → ცენტრის არჩევა → სტატუსი.
- მეორე განაცხადი უნდა დაიბლოკოს; ტევადობა 1-ზე დააყენეთ და ორი ანგარიშით სცადეთ.
- ჩვეულებრივ მომხმარებელს admin.html არ უნდა გაეხსნას.
- ადმინ პანელიდან გააგზავნეთ სატესტო წერილი საკუთარ თავზე.

## რა არ არის შესრულებული ✅/❗
ცენტრის შეცვლა მონაწილის მიერ, ცალკე გვერდები (ყველაფერი dashboard/admin-შია), განაცხადის გაუქმება, ელფოსტის rate limit (დაცულია მხოლოდ ადმინით, პაკეტებით და დუბლიკატის დაცვით).
