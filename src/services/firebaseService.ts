import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
  increment,
  writeBatch,
  limit,
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, auth, storage } from '../lib/firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errMessage = error instanceof Error ? error.message : String(error);
  if (errMessage.toLowerCase().includes('quota')) {
    console.warn(`Firestore quota limit exceeded during ${operationType} on ${path}.`);
    return;
  }
  const errInfo: FirestoreErrorInfo = {
    error: errMessage,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function isPlainObject(val: unknown): val is Record<string, any> {
  return (
    val !== null &&
    typeof val === 'object' &&
    Object.getPrototypeOf(val) === Object.prototype
  );
}

function cleanData(obj: any): any {
  if (Array.isArray(obj)) {
    return obj
      .filter((v) => v !== undefined && v !== null)
      .map((v) => (isPlainObject(v) || Array.isArray(v) ? cleanData(v) : v));
  }
  const newObj: any = {};
  Object.keys(obj).forEach((key) => {
    const val = obj[key];
    if (val === undefined || val === null) return;
    if (isPlainObject(val) || Array.isArray(val)) {
      newObj[key] = cleanData(val);
    } else {
      newObj[key] = val;
    }
  });
  return newObj;
}

export const firebaseService = {
  fetchCollectionOnce: async <T>(
    collectionPath: string,
    orderField?: string,
    orderDir: 'asc' | 'desc' = 'desc',
    limitCount?: number
  ): Promise<T[]> => {
    try {
      const maxItems = limitCount || 200;
      const q = orderField
        ? query(collection(db, collectionPath), orderBy(orderField, orderDir), limit(maxItems))
        : query(collection(db, collectionPath), limit(maxItems));
      const snapshot = await getDocs(q);
      return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as T));
    } catch (error) {
      const errStr = error instanceof Error ? error.message : String(error);
      if (errStr.toLowerCase().includes('quota')) {
        return [];
      }
      console.warn(`Error fetching ${collectionPath}:`, error);
      return [];
    }
  },

  saveDocument: async (collectionPath: string, id: string, data: any) => {
    try {
      const docRef = doc(db, collectionPath, id);
      const cleaned = cleanData(data);
      await setDoc(docRef, { ...cleaned, updatedAt: serverTimestamp() }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${collectionPath}/${id}`);
    }
  },

  addDocument: async (collectionPath: string, data: any) => {
    try {
      const colRef = collection(db, collectionPath);
      const docRef = doc(colRef);
      const id = docRef.id;
      const cleaned = cleanData(data);
      await setDoc(docRef, {
        ...cleaned,
        id,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, collectionPath);
    }
  },

  updateDocument: async (collectionPath: string, id: string, data: any) => {
    try {
      const docRef = doc(db, collectionPath, id);
      const cleaned = cleanData(data);
      await setDoc(docRef, { ...cleaned, updatedAt: serverTimestamp() }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${collectionPath}/${id}`);
    }
  },

  replaceDocument: async (collectionPath: string, id: string, data: any) => {
    try {
      const docRef = doc(db, collectionPath, id);
      const cleaned = cleanData(data);
      await setDoc(docRef, {
        ...cleaned,
        id,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${collectionPath}/${id}`);
    }
  },

  incrementDocumentField: async (
    collectionPath: string,
    id: string,
    field: string,
    amount: number
  ) => {
    try {
      const docRef = doc(db, collectionPath, id);
      await setDoc(
        docRef,
        { [field]: increment(amount), updatedAt: serverTimestamp() },
        { merge: true }
      );
    } catch (error) {
      console.warn(`Failed to increment ${field} in ${collectionPath}/${id}:`, error);
    }
  },

  deleteDocument: async (collectionPath: string, id: string) => {
    try {
      const docRef = doc(db, collectionPath, id);
      await deleteDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${collectionPath}/${id}`);
    }
  },

  batchWriteDocuments: async (
    updates: { collectionPath: string; id?: string; data: any; type: 'set' | 'add' | 'replace' }[]
  ) => {
    try {
      const b = writeBatch(db);
      updates.forEach((update) => {
        const docRef = update.id
          ? doc(db, update.collectionPath, update.id)
          : doc(collection(db, update.collectionPath));
        const cleaned = cleanData(update.data);
        const data = {
          ...cleaned,
          updatedAt: serverTimestamp(),
          ...(update.type === 'add' ? { createdAt: serverTimestamp(), id: docRef.id } : {}),
          ...(update.type === 'replace' ? { id: docRef.id } : {}),
        };
        if (update.type === 'set') {
          b.set(docRef, data, { merge: true });
        } else {
          b.set(docRef, data);
        }
      });
      await b.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'batch');
    }
  },

  getDocument: async <T>(collectionPath: string, id: string): Promise<T | null> => {
    try {
      const docRef = doc(db, collectionPath, id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as T;
      }
      return null;
    } catch (error) {
      const errStr = error instanceof Error ? error.message : String(error);
      if (errStr.toLowerCase().includes('quota')) {
        return null;
      }
      handleFirestoreError(error, OperationType.GET, `${collectionPath}/${id}`);
      return null;
    }
  },

  uploadImageBlob: async (folder: string, blob: Blob): Promise<string> => {
    const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
    const storageRef = ref(storage, `${folder}/${fileName}`);
    const task = uploadBytesResumable(storageRef, blob, { contentType: 'image/jpeg' });

    return await new Promise<string>((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          try {
            task.cancel();
          } catch {}
          reject(new Error('Storage upload timed out'));
        }
      }, 3500);

      task.on(
        'state_changed',
        undefined,
        (error) => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(error);
          }
        },
        async () => {
          if (settled) return;
          try {
            const url = await getDownloadURL(task.snapshot.ref);
            settled = true;
            clearTimeout(timer);
            resolve(url);
          } catch (err) {
            settled = true;
            clearTimeout(timer);
            reject(err);
          }
        }
      );
    });
  },
};
