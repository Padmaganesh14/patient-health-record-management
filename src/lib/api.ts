import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut as firebaseSignOut,
    onAuthStateChanged
} from "firebase/auth";
import {
    doc,
    getDoc,
    setDoc,
    updateDoc,
    collection,
    getDocs,
    query,
    where,
    orderBy,
    addDoc,
    Timestamp,
    increment
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth, db, storage } from "./firebase";

export const api = {
    auth: {
        login: async ({ email, password }: any) => {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const userDoc = await getDoc(doc(db, "users", userCredential.user.uid));

            if (!userDoc.exists()) {
                throw new Error("User record not found in database. Please sign up again.");
            }

            const userData = userDoc.data() as any;
            return {
                user: { id: userCredential.user.uid, ...userData }
            };
        },

        signup: async ({ email, password, fullName, role, phone }: any) => {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const userData = {
                fullName,
                role,
                phone,
                email,
                createdAt: Timestamp.now()
            };
            await setDoc(doc(db, "users", userCredential.user.uid), userData);

            // If it's a patient, increment total patient count in a stats doc
            if (role === 'patient') {
                await setDoc(doc(db, "stats", "overview"), { patients: increment(1) }, { merge: true });
            }

            return {
                user: { id: userCredential.user.uid, ...userData }
            };
        },

        waitForAuth: () => new Promise((resolve) => {
            const unsubscribe = onAuthStateChanged(auth, (user) => {
                unsubscribe();
                resolve(user);
            });
        }),

        getProfile: async () => {
            let user = auth.currentUser;
            if (!user) {
                user = await api.auth.waitForAuth() as any;
            }
            if (!user) throw new Error("No user logged in");

            const userDoc = await getDoc(doc(db, "users", user.uid));
            if (!userDoc.exists()) {
                throw new Error("User profile not found in database.");
            }
            const data = userDoc.data() as any;
            return {
                id: user.uid,
                ...data,
                createdAt: data?.createdAt?.toDate?.() || data?.createdAt
            };
        },


        listPatients: async () => {
            const q = query(collection(db, "users"), where("role", "==", "patient"), orderBy("createdAt", "desc"));
            const querySnapshot = await getDocs(q);
            return querySnapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    _id: doc.id,
                    ...data,
                    createdAt: data?.createdAt?.toDate?.() || data?.createdAt
                };
            });
        },

        getPatientById: async (id: string) => {
            const docRef = doc(db, "users", id);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                const data = docSnap.data();
                return {
                    _id: docSnap.id,
                    ...data,
                    createdAt: data?.createdAt?.toDate?.() || data?.createdAt
                };
            }
            throw new Error("Patient not found");
        },

        signOut: () => firebaseSignOut(auth)
    },

    appointments: {
        list: async () => {
            const user = auth.currentUser;
            if (!user) return [];

            const userDoc = await getDoc(doc(db, "users", user.uid));
            const role = userDoc.data()?.role;

            let q;
            if (role === 'doctor') {
                q = query(collection(db, "appointments"), orderBy("appointmentDate", "asc"));
            } else {
                q = query(collection(db, "appointments"), where("patientId", "==", user.uid), orderBy("appointmentDate", "asc"));
            }

            const querySnapshot = await getDocs(q);
            const appointments = await Promise.all(querySnapshot.docs.map(async (d) => {
                const data = d.data() as any;

                let patientData = { fullName: "Unknown Patient", email: "N/A" };
                if (data.patientId) {
                    const pDoc = await getDoc(doc(db, "users", data.patientId));
                    if (pDoc.exists()) patientData = pDoc.data() as any;
                }

                let doctorData = null;
                if (data.doctorId) {
                    const dDoc = await getDoc(doc(db, "users", data.doctorId));
                    if (dDoc.exists()) doctorData = dDoc.data() as any;
                }

                return {
                    _id: d.id,
                    ...data,
                    patientId: { ...patientData, id: data.patientId },
                    doctorId: doctorData ? { ...doctorData, id: data.doctorId } : null,
                    createdAt: data?.createdAt?.toDate?.() || data?.createdAt
                };
            }));
            return appointments;
        },


        listByPatientId: async (patientId: string) => {
            const q = query(collection(db, "appointments"), where("patientId", "==", patientId), orderBy("appointmentDate", "desc"));
            const querySnapshot = await getDocs(q);
            return querySnapshot.docs.map(doc => {
                const data = doc.data() as any;
                return {
                    _id: doc.id,
                    ...data,
                    createdAt: data?.createdAt?.toDate?.() || data?.createdAt
                };
            });
        },

        create: async (data: any) => {
            const user = auth.currentUser;
            if (!user) throw new Error("Unauthorized");

            const docRef = await addDoc(collection(db, "appointments"), {
                ...data,
                patientId: user.uid,
                status: 'pending',
                createdAt: Timestamp.now()
            });

            await setDoc(doc(db, "stats", "overview"), { appointments: increment(1) }, { merge: true });

            return { _id: docRef.id };
        },

        update: async (id: string, data: any) => {
            const docRef = doc(db, "appointments", id);
            await updateDoc(docRef, data);
            return { success: true };
        }
    },

    reports: {
        list: async () => {
            const user = auth.currentUser;
            if (!user) return [];

            const userDoc = await getDoc(doc(db, "users", user.uid));
            const role = userDoc.data()?.role;

            let q;
            if (role === 'doctor') {
                q = query(collection(db, "medical Reports"), orderBy("uploadedAt", "desc"));
            } else {
                q = query(collection(db, "medical Reports"), where("patientId", "==", user.uid), orderBy("uploadedAt", "desc"));
            }

            const querySnapshot = await getDocs(q);
            const reports = await Promise.all(querySnapshot.docs.map(async (d) => {
                const data = d.data() as any;
                let patientData = { fullName: "Deleted Patient", email: "N/A" };

                if (data.patientId) {
                    try {
                        const patientDoc = await getDoc(doc(db, "users", data.patientId));
                        if (patientDoc.exists()) {
                            patientData = patientDoc.data() as any;
                        }
                    } catch (e) {
                        console.warn(`Could not fetch patient ${data.patientId}`, e);
                    }
                }

                return {
                    _id: d.id,
                    ...data,
                    patientId: { ...patientData, id: data.patientId },
                    uploadedAt: data?.uploadedAt?.toDate?.() || data?.uploadedAt
                };
            }));
            return reports;
        },

        listByPatientId: async (patientId: string) => {
            if (!patientId) return [];
            try {
                const q = query(collection(db, "medical Reports"), where("patientId", "==", patientId), orderBy("uploadedAt", "desc"));
                const querySnapshot = await getDocs(q);
                return querySnapshot.docs.map(doc => {
                    const data = doc.data() as any;
                    return {
                        _id: doc.id,
                        ...data,
                        uploadedAt: data?.uploadedAt?.toDate?.() || data?.uploadedAt
                    };
                });
            } catch (error) {
                console.error("error in listByPatientId:", error);
                return []; // Return empty instead of crashing
            }
        },


        create: async (data: any) => {
            const user = auth.currentUser;
            if (!user) throw new Error("Unauthorized");

            const docRef = await addDoc(collection(db, "medical Reports"), {
                ...data,
                patientId: user.uid,
                uploadedAt: Timestamp.now()
            });

            await setDoc(doc(db, "stats", "overview"), { reports: increment(1) }, { merge: true });

            return { _id: docRef.id };
        },

        uploadFile: async (file: File, path: string) => {
            const storageRef = ref(storage, path);
            await uploadBytes(storageRef, file);
            return await getDownloadURL(storageRef);
        }
    },

    dashboard: {
        getStats: async () => {
            const docSnap = await getDoc(doc(db, "stats", "overview"));
            if (docSnap.exists()) {
                return docSnap.data();
            }
            return { patients: 0, appointments: 0, reports: 0 };
        }
    }
};
