// Where the crew poll's counts live (Firestore, free Spark plan, no billing account).
// The web API key is meant to be public: firestore.rules is what protects the data.
// Leave apiKey or projectId empty and the poll stays off (the panel says the connection is lost).
export const POLL_CONFIG = {
  projectId: 'pocket-planets-518019',
  databaseId: 'pocket-planets-colonists-choice',
  apiKey: 'AIzaSyCbJqCMjbmFk17FtnxDZGAQcEJ_nFcetio',
};
