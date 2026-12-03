# Digital Village Portal – Kapeya

यह एक शुरुआती static website package है।

## मोबाइल पर इस्तेमाल
1. ZIP डाउनलोड करके Android के Files / Downloads में खोलें।
2. ZIP को Extract करें।
3. `index.html` वेबसाइट का शुरुआती पेज है।
4. `firebase-config.js` में Firebase Web App config पहले से रखा गया है।
5. `firestore.rules` में वे Rules हैं जिन्हें Firebase Console → Firestore Database → Rules में लगाया जा सकता है।

## जरूरी स्थिति
इस पैकेज में Firebase config और rules शामिल हैं, लेकिन वास्तविक Firebase Authentication login, Admin CRUD dashboard, live complaints submission और database से content पढ़ने/लिखने का JavaScript integration अभी शामिल नहीं है। इन्हें अलग अगले चरण में बनाना होगा।

## सुरक्षा
- किसी के साथ Firebase password या Admin SDK private key साझा न करें।
- Admin ईमेल को Firebase Authentication में verify करना आवश्यक है।
- Rules में दिए गए collection names वेबसाइट के code से मेल खाने चाहिए।
