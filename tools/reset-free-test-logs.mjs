const confirmation='DELETE_FREE_TEST_LOGS';
if(process.env.CONFIRM_FREE_TEST_LOG_RESET!==confirmation){
  console.error(`Refusing to delete data. Set CONFIRM_FREE_TEST_LOG_RESET=${confirmation} and try again.`);
  process.exit(2);
}

let serviceAccount;
try{
  serviceAccount=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON||'');
}catch{
  console.error('FIREBASE_SERVICE_ACCOUNT_JSON is missing or is not valid JSON.');
  process.exit(2);
}

// Load Firebase only after both destructive-operation guards have passed. This
// keeps the script safely self-refusing even before dependencies are installed.
const [{cert,getApps,initializeApp},{getFirestore}]=await Promise.all([
  import('firebase-admin/app'),
  import('firebase-admin/firestore')
]);
const app=getApps().find(item=>item.name==='career-buddy-free-reset')||initializeApp({credential:cert(serviceAccount)},'career-buddy-free-reset');
const store=getFirestore(app);
const batchSize=400;

// These collections contain only anonymous Free Snapshot sessions, browser
// claims, or first-party funnel counters. Paid sessions, payments, coupons,
// verified accounts, report records and general cost logs are deliberately not
// included.
const freeOnlyCollections=[
  'buddyPreviewLimits',
  'buddyGuestReportLimitsV1',
  'buddyGuestNetworkLimitsV1',
  'buddyFreeBrowserClaimsV1',
  'buddyFreeBrowserClaimsV2',
  'buddyGuestSessionsV1',
  'buddyGuestSessionsV2',
  'buddyFunnelDailyV1',
  'buddyFunnelDailyV2',
  'buddyFunnelUniqueEventsV1',
  'buddyFunnelUniqueEventsV2'
];

const freeUsageTypes=[
  'free-role-guidance-cache-miss',
  'free-personal-insight',
  'free-snapshot-local-guidance',
  'free-snapshot-cache-hit'
];

async function deleteQuery(makeQuery,label){
  let deleted=0;
  while(true){
    const snap=await makeQuery().limit(batchSize).get();
    if(snap.empty)break;
    const batch=store.batch();
    for(const doc of snap.docs)batch.delete(doc.ref);
    await batch.commit();
    deleted+=snap.size;
    process.stdout.write(`\r${label}: ${deleted} deleted`);
  }
  process.stdout.write(`\r${label}: ${deleted} deleted\n`);
  return deleted;
}

let total=0;
for(const collection of freeOnlyCollections){
  total+=await deleteQuery(()=>store.collection(collection),collection);
}
for(const type of freeUsageTypes){
  total+=await deleteQuery(
    ()=>store.collection('buddyPreviewUsage').where('type','==',type),
    `buddyPreviewUsage type=${type}`
  );
}

if(process.env.RESET_FREE_ROLE_CACHE==='1'){
  total+=await deleteQuery(()=>store.collection('buddyRoleSnapshotGuidanceV4'),'buddyRoleSnapshotGuidanceV4');
}

console.log(`Free-test reset complete. ${total} records deleted. Paid and verified-user records were not touched.`);
