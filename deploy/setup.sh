#!/usr/bin/env bash
# הגדרה חד-פעמית של Google Cloud לחנות. מריצים ב-Cloud Shell מתוך תיקיית הפרויקט:
#   bash deploy/setup.sh
# אפשר להריץ שוב בבטחה — מה שכבר קיים לא ייווצר מחדש.
set -euo pipefail

PROJECT_ID="$(gcloud config get-value project 2>/dev/null)"
REGION="${REGION:-me-west1}"          # תל אביב
SERVICE=cards-shop
REPO=shop
BUCKET="${PROJECT_ID}-shop-images"
RUNTIME_SA="shop-runtime@${PROJECT_ID}.iam.gserviceaccount.com"
DEPLOY_SA="shop-deployer@${PROJECT_ID}.iam.gserviceaccount.com"

[ -n "$PROJECT_ID" ] || { echo "לא נבחר פרויקט. הריצו: gcloud config set project <PROJECT_ID>"; exit 1; }
[ -f cloudbuild.yaml ] || { echo "יש להריץ מתוך תיקיית הפרויקט (שבה נמצא cloudbuild.yaml)"; exit 1; }
echo "▶ פרויקט: $PROJECT_ID | אזור: $REGION"

echo "▶ מפעיל שירותים (לוקח דקה-שתיים)..."
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  firestore.googleapis.com secretmanager.googleapis.com storage.googleapis.com iam.googleapis.com --quiet

echo "▶ מסד נתונים Firestore"
gcloud firestore databases describe --database='(default)' >/dev/null 2>&1 \
  || gcloud firestore databases create --database='(default)' --location="$REGION" --type=firestore-native --quiet

echo "▶ מאגר לתמונות של האתר (Artifact Registry)"
gcloud artifacts repositories describe "$REPO" --location="$REGION" >/dev/null 2>&1 \
  || gcloud artifacts repositories create "$REPO" --repository-format=docker --location="$REGION" --quiet

echo "▶ דלי לתמונות מוצרים (פרטי — התמונות מוגשות דרך האתר)"
gcloud storage buckets describe "gs://$BUCKET" >/dev/null 2>&1 \
  || gcloud storage buckets create "gs://$BUCKET" --location="$REGION" --uniform-bucket-level-access --public-access-prevention --quiet

echo "▶ חשבונות שירות והרשאות"
for sa in shop-runtime shop-deployer; do
  gcloud iam service-accounts describe "$sa@${PROJECT_ID}.iam.gserviceaccount.com" >/dev/null 2>&1 \
    || gcloud iam service-accounts create "$sa" --display-name="$sa" --quiet
done
sleep 5
bind() { gcloud projects add-iam-policy-binding "$PROJECT_ID" --member="serviceAccount:$1" --role="$2" --condition=None --quiet >/dev/null; }
# האתר עצמו: קריאה/כתיבה ל-Firestore ולדלי התמונות
bind "$RUNTIME_SA" roles/datastore.user
gcloud storage buckets add-iam-policy-binding "gs://$BUCKET" --member="serviceAccount:$RUNTIME_SA" --role=roles/storage.objectAdmin --quiet >/dev/null
# חשבון ההעלאה: בונה ומעלה גרסאות חדשות
for role in roles/run.admin roles/artifactregistry.writer roles/logging.logWriter roles/storage.objectViewer; do bind "$DEPLOY_SA" "$role"; done
gcloud iam service-accounts add-iam-policy-binding "$RUNTIME_SA" --member="serviceAccount:$DEPLOY_SA" --role=roles/iam.serviceAccountUser --quiet >/dev/null

echo "▶ סודות (Secret Manager)"
put_secret() { # name value [only-if-missing]
  if gcloud secrets describe "$1" >/dev/null 2>&1; then
    [ "${3:-}" = "keep" ] && return 0
    printf '%s' "$2" | gcloud secrets versions add "$1" --data-file=- --quiet >/dev/null
  else
    printf '%s' "$2" | gcloud secrets create "$1" --data-file=- --replication-policy=automatic --quiet >/dev/null
  fi
  gcloud secrets add-iam-policy-binding "$1" --member="serviceAccount:$RUNTIME_SA" --role=roles/secretmanager.secretAccessor --quiet >/dev/null
}
if gcloud secrets describe shop-admin-password >/dev/null 2>&1; then
  read -r -p "סיסמת הניהול כבר קיימת. להחליף? (y/N) " ans
else ans=y; fi
if [ "$ans" = "y" ]; then
  while true; do
    read -r -s -p "בחרו סיסמה לממשק הניהול (לפחות 10 תווים): " PW; echo
    [ ${#PW} -ge 10 ] && break; echo "קצרה מדי"
  done
  put_secret shop-admin-password "$PW"
fi
put_secret shop-session-secret "$(openssl rand -hex 32)" keep
put_secret shop-grow-api-key "none" keep
put_secret shop-smtp-password "none" keep
put_secret shop-resend-api-key "none" keep

echo "▶ בנייה והעלאה ראשונה (3-5 דקות)..."
gcloud builds submit --config cloudbuild.yaml \
  --service-account="projects/$PROJECT_ID/serviceAccounts/$DEPLOY_SA" \
  --substitutions="_REGION=$REGION" .

URL="$(gcloud run services describe "$SERVICE" --region="$REGION" --format='value(status.url)')"
echo "▶ הגדרות האתר"
# משתמשים ב-## כמפריד כדי שאפשר יהיה לכתוב שם חנות עם רווחים
gcloud run services update "$SERVICE" --region="$REGION" --quiet \
  --update-env-vars="^##^BASE_URL=$URL##GROW_MODE=${GROW_MODE:-mock}##STORE_NAME=${STORE_NAME:-חנות קלפים}##SHIPPING_FEE=${SHIPPING_FEE:-30}##FREE_SHIPPING_OVER=${FREE_SHIPPING_OVER:-300}" >/dev/null

cat <<EOF

✅ האתר באוויר: $URL
   ממשק ניהול:  $URL/admin

נשאר צעד אחד — עדכון אוטומטי מ-GitHub (בדפדפן):
 1. https://console.cloud.google.com/cloud-build/triggers?project=$PROJECT_ID
 2. Region: global  →  Connect repository  →  GitHub  →  לאשר ולבחור את ה-repo
 3. Create trigger:
      Event: Push to a branch   |   Branch: ^main\$
      Configuration: Cloud Build configuration file  →  cloudbuild.yaml
      Service account: shop-deployer
 מעכשיו כל push ל-main יעלה לאתר תוך כמה דקות.
EOF
