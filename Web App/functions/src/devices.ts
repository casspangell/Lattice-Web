import { getFirestore } from "firebase-admin/firestore";

export type RegisteredDevice = {
  deviceId: string;
  token: string;
  platform: string;
};

export async function getRegisteredDeviceTokens(clientUid: string): Promise<RegisteredDevice[]> {
  if (!clientUid) {
    return [];
  }

  const snapshot = await getFirestore()
    .collection("clientLinks")
    .doc(clientUid)
    .collection("devices")
    .get();

  return snapshot.docs
    .map((deviceDoc) => {
      const data = deviceDoc.data();
      return {
        deviceId: deviceDoc.id,
        token: typeof data.token === "string" ? data.token : "",
        platform: typeof data.platform === "string" ? data.platform : "",
        invalid: data.invalid === true,
      };
    })
    .filter((device) => device.token && !device.invalid)
    .map(({ deviceId, token, platform }) => ({ deviceId, token, platform }));
}

export async function markDeviceTokenInvalid(clientUid: string, deviceId: string): Promise<void> {
  await getFirestore()
    .collection("clientLinks")
    .doc(clientUid)
    .collection("devices")
    .doc(deviceId)
    .set(
      {
        invalid: true,
        updatedAt: new Date(),
      },
      { merge: true },
    );
}
