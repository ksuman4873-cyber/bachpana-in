# बचपना.इन (Bachpana.in) — प्रोडक्शन लॉन्च गाइड

इस फ़ोल्डर में **बचपना.इन** की पूरी मल्टी-फ़ाइल वेबसाइट है — जिसमें सभी **5 रियल मल्टीप्लेयर गेम्स** (`games/`), Web Audio API देसी साउंड इफ़ेक्ट्स (`js/audio.js`), CSS/Canvas एनिमेशन, मोबाइल + लैपटॉप सपोर्ट, हिंदी/हिंग्लिश टॉगल, और असली Supabase Realtime सिंक (`js/room.js`) शामिल हैं।

## चरण-दर-चरण लाइव लॉन्च कैसे करें?

1. **ZIP निकालकर VS Code में खोलें**
   - इस ZIP फ़ाइल को Extract करें। सुनिश्चित करें कि `index.html`, `css/`, `js/`, `games/`, `data/`, `assets/`, `pages/` एक ही `bachpana` फ़ोल्डर के अंदर दिख रहे हैं।

2. **Supabase प्रोजेक्ट बनाएँ (लगभग 2 मिनट)**
   - [supabase.com](https://supabase.com) पर जाएँ → **New Project** बनाएँ।
   - **Project Settings → API** से दो चीज़ें कॉपी करें:
     1. **Project URL** (जैसे `https://xxxx.supabase.co`)
     2. **Publishable / anon key** *(ध्यान दें: `service_role` key कभी न डालें!)*
   - प्रोजेक्ट में **Realtime** डिफ़ॉल्ट रूप से चालू रहता है (Broadcast + Presence दोनों काम करेंगे)।

3. **`js/config.js` में असली की डालें**
   - `js/config.js` खोलें और `SUPABASE_URL` व `SUPABASE_ANON_KEY` के बीच अपनी कॉपी की हुई वैल्यू पेस्ट करके सेव करें।

4. **GitHub पर अपलोड करें**
   - GitHub पर एक नई Repository बनाएँ (जैसे `bachpana-in`)।
   - पूरा `bachpana` फ़ोल्डर के अंदर की सभी फ़ाइलें अपलोड/पुश करें ताकि `index.html` सबसे ऊपर (root में) रहे।

5. **Cloudflare Pages पर लाइव करें**
   - Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**।
   - अपनी `bachpana-in` रिपॉजिटरी चुनें।
   - **Build command:** खाली छोड़ें।
   - **Build output directory:** `/` या `.` रखें।
   - **Save and Deploy** दबाएँ — कुछ ही मिनटों में `*.pages.dev` लाइव लिंक मिल जाएगा!

6. **अपना डोमेन `bachpana.in` जोड़ें**
   - Cloudflare Pages → **Custom domains → Set up a custom domain** → `bachpana.in` और `www.bachpana.in` जोड़ें।
   - Google Search Console में `https://bachpana.in` वेरिफ़ाई करके `https://bachpana.in/sitemap.xml` सबमिट करें।

7. **क्रॉस-डिवाइस टेस्ट**
   - एक लैपटॉप और कम से कम 2–3 मोबाइल पर एक ही रूम कोड खोलकर पाँचों गेम्स, रीकनेक्ट, होस्ट ट्रांसफ़र, आवाज़ और कीबोर्ड/टच कंट्रोल जाँच लें।

## गोपनीयता व सुरक्षा नोट (वैकल्पिक अपग्रेड)
- **हैंड क्रिकेट** में पहले से `SHA-256 commit-reveal` सुरक्षा लगी है।
- **राजा-मंत्री-चोर-सिपाही** हर राउंड शुद्ध क्रिप्टो-रैंडम (`Fisher-Yates + crypto.getRandomValues`) से बिना किसी रोटेशन के पर्चियाँ बाँटता है। दोस्तों के सामान्य खेल के लिए यह बढ़िया चलता है; भविष्य में भारी कॉम्पिटिटिव टूर्नामेंट के लिए इसे Supabase Edge Function में सर्वर-साइड डील पर अपग्रेड किया जा सकता है।
