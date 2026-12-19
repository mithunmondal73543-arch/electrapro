import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase/client.ts';
import type {
  ElectricianAvailability,
  ElectricianProfile,
  ElectricianRegistrationInput,
  ElectricianReview,
  ElectricianVerificationStatus,
} from '../types/index.ts';

const ELECTRICIANS_PATH = 'electricians';

function toIsoString(value: unknown): string | null {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return null;
}

function mapElectricianDoc(id: string, data: DocumentData): ElectricianProfile {
  const ratingSum = typeof data.ratingSum === 'number' ? data.ratingSum : 0;
  const reviewCount = typeof data.reviewCount === 'number' ? data.reviewCount : 0;
  const averageRating =
    reviewCount > 0 ? Math.round((ratingSum / reviewCount) * 10) / 10 : null;

  return {
    id,
    ownerUid: String(data.ownerUid || id),
    displayName: String(data.displayName || ''),
    businessName: String(data.businessName || ''),
    phone: String(data.phone || ''),
    whatsappNumber: String(data.whatsappNumber || ''),
    photoUrl: String(data.photoUrl || ''),
    serviceArea: String(data.serviceArea || ''),
    city: String(data.city || ''),
    pinCode: String(data.pinCode || ''),
    latitude: typeof data.latitude === 'number' ? data.latitude : 0,
    longitude: typeof data.longitude === 'number' ? data.longitude : 0,
    skills: Array.isArray(data.skills)
      ? data.skills.filter((s): s is string => typeof s === 'string')
      : [],
    availabilityStatus:
      data.availabilityStatus === 'busy' || data.availabilityStatus === 'offline'
        ? data.availabilityStatus
        : 'available',
    verificationStatus:
      data.verificationStatus === 'verified' || data.verificationStatus === 'unverified'
        ? data.verificationStatus
        : 'pending_review',
    licenseNumber: String(data.licenseNumber || ''),
    bio: String(data.bio || ''),
    ratingSum,
    reviewCount,
    averageRating,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function listRegisteredElectricians(limitCount = 50): Promise<ElectricianProfile[]> {
  try {
    const q = query(collection(db, ELECTRICIANS_PATH), limit(limitCount));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => mapElectricianDoc(docSnap.id, docSnap.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, ELECTRICIANS_PATH);
  }
}

export async function getElectricianProfileByUid(uid: string): Promise<ElectricianProfile | null> {
  const path = `${ELECTRICIANS_PATH}/${uid}`;
  try {
    const snap = await getDoc(doc(db, ELECTRICIANS_PATH, uid));
    if (!snap.exists()) return null;
    return mapElectricianDoc(snap.id, snap.data());
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function getElectricianReviews(
  electricianId: string,
  limitCount = 20
): Promise<ElectricianReview[]> {
  const path = `${ELECTRICIANS_PATH}/${electricianId}/reviews`;
  try {
    const q = query(
      collection(db, ELECTRICIANS_PATH, electricianId, 'reviews'),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        electricianId: String(data.electricianId || electricianId),
        authorUid: String(data.authorUid || d.id),
        authorName: String(data.authorName || ''),
        rating: typeof data.rating === 'number' ? data.rating : 0,
        comment: String(data.comment || ''),
        createdAt: toIsoString(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export function validateElectricianInput(input: ElectricianRegistrationInput): string | null {
  const name = input.displayName.trim();
  if (name.length < 2 || name.length > 80) {
    return 'Full name must be between 2 and 80 characters.';
  }
  if (input.businessName.trim().length > 100) {
    return 'Business name must be 100 characters or fewer.';
  }
  const phone = input.phone.trim();
  if (!/^\+?[0-9\s\-()]{7,24}$/.test(phone)) {
    return 'Please enter a valid contact phone number (7 to 24 characters).';
  }
  const whatsapp = input.whatsappNumber.trim();
  if (whatsapp && !/^\+?[0-9\s\-()]{7,24}$/.test(whatsapp)) {
    return 'WhatsApp number must be 7 to 24 digits (or left blank).';
  }
  const photoUrl = input.photoUrl.trim();
  if (photoUrl && (!/^https?:\/\/.+/.test(photoUrl) || photoUrl.length > 500)) {
    return 'Profile photo URL must start with http:// or https:// and be 500 characters or fewer.';
  }
  if (input.serviceArea.trim().length < 2 || input.serviceArea.trim().length > 120) {
    return 'Service area must be between 2 and 120 characters.';
  }
  if (input.city.trim().length < 2 || input.city.trim().length > 80) {
    return 'City must be between 2 and 80 characters.';
  }
  const pin = input.pinCode.trim();
  if (pin && !/^[a-zA-Z0-9\s\-]{0,16}$/.test(pin)) {
    return 'PIN / postal code may contain up to 16 letters, digits, spaces, or hyphens.';
  }
  if (
    !Number.isFinite(input.latitude) ||
    !Number.isFinite(input.longitude) ||
    input.latitude < -90 ||
    input.latitude > 90 ||
    input.longitude < -180 ||
    input.longitude > 180
  ) {
    return 'Valid service latitude (-90 to 90) and longitude (-180 to 180) are required.';
  }
  const cleanSkills = input.skills.map((s) => s.trim()).filter(Boolean).slice(0, 12);
  if (cleanSkills.length === 0 || cleanSkills[0].length > 48) {
    return 'Please choose at least one electrical skill or service category.';
  }
  if (input.licenseNumber.trim().length > 64) {
    return 'License number must be 64 characters or fewer.';
  }
  if (input.bio.trim().length > 500) {
    return 'Bio must be 500 characters or fewer.';
  }
  return null;
}

export async function upsertMyElectricianProfile(
  input: ElectricianRegistrationInput
): Promise<ElectricianProfile> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    throw new Error('Please sign in with a verified Google account before registering.');
  }

  const validationError = validateElectricianInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const uid = currentUser.uid;
  const docRef = doc(db, ELECTRICIANS_PATH, uid);
  const privateRef = doc(db, ELECTRICIANS_PATH, uid, 'private', 'account');
  const cleanSkills = input.skills
    .map((s) => s.trim().slice(0, 48))
    .filter(Boolean)
    .slice(0, 12);

  try {
    const existingSnap = await getDoc(docRef);

    if (!existingSnap.exists()) {
      const batch = writeBatch(db);
      batch.set(docRef, {
        ownerUid: uid,
        displayName: input.displayName.trim(),
        businessName: input.businessName.trim(),
        phone: input.phone.trim(),
        whatsappNumber: input.whatsappNumber.trim(),
        photoUrl: input.photoUrl.trim(),
        serviceArea: input.serviceArea.trim(),
        city: input.city.trim(),
        pinCode: input.pinCode.trim(),
        latitude: Number(input.latitude),
        longitude: Number(input.longitude),
        skills: cleanSkills,
        availabilityStatus: input.availabilityStatus,
        verificationStatus: 'pending_review',
        licenseNumber: input.licenseNumber.trim(),
        bio: input.bio.trim(),
        ratingSum: 0,
        reviewCount: 0,
        lastReviewerUid: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(privateRef, {
        ownerUid: uid,
        accountEmail: (currentUser.email || '').slice(0, 160),
        verificationNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await updateDoc(docRef, {
        displayName: input.displayName.trim(),
        businessName: input.businessName.trim(),
        phone: input.phone.trim(),
        whatsappNumber: input.whatsappNumber.trim(),
        photoUrl: input.photoUrl.trim(),
        serviceArea: input.serviceArea.trim(),
        city: input.city.trim(),
        pinCode: input.pinCode.trim(),
        latitude: Number(input.latitude),
        longitude: Number(input.longitude),
        skills: cleanSkills,
        availabilityStatus: input.availabilityStatus,
        licenseNumber: input.licenseNumber.trim(),
        bio: input.bio.trim(),
        updatedAt: serverTimestamp(),
      });
    }

    const updatedSnap = await getDoc(docRef);
    if (!updatedSnap.exists()) {
      throw new Error('Profile saved, but could not reload confirmation.');
    }
    return mapElectricianDoc(updatedSnap.id, updatedSnap.data());
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${ELECTRICIANS_PATH}/${uid}`);
  }
}

export async function updateMyAvailability(
  availabilityStatus: ElectricianAvailability
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    throw new Error('Please sign in first.');
  }
  const path = `${ELECTRICIANS_PATH}/${currentUser.uid}`;
  try {
    await updateDoc(doc(db, ELECTRICIANS_PATH, currentUser.uid), {
      availabilityStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminSetVerificationStatus(
  electricianId: string,
  verificationStatus: ElectricianVerificationStatus
): Promise<void> {
  const path = `${ELECTRICIANS_PATH}/${electricianId}`;
  try {
    await updateDoc(doc(db, ELECTRICIANS_PATH, electricianId), {
      verificationStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function submitElectricianReview(
  electricianId: string,
  rating: number,
  comment: string
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    throw new Error('Please sign in with Google to submit a verified review.');
  }
  if (currentUser.uid === electricianId) {
    throw new Error('Electricians cannot review their own listing.');
  }
  const roundedRating = Math.round(rating);
  if (roundedRating < 1 || roundedRating > 5) {
    throw new Error('Rating must be between 1 and 5 stars.');
  }

  const electricianRef = doc(db, ELECTRICIANS_PATH, electricianId);
  const reviewRef = doc(db, ELECTRICIANS_PATH, electricianId, 'reviews', currentUser.uid);

  try {
    const [elecSnap, existingReview] = await Promise.all([
      getDoc(electricianRef),
      getDoc(reviewRef),
    ]);

    if (!elecSnap.exists()) {
      throw new Error('Electrician listing not found.');
    }
    if (existingReview.exists()) {
      throw new Error('You have already submitted a review for this electrician.');
    }

    const currentData = elecSnap.data();
    const prevSum = typeof currentData.ratingSum === 'number' ? currentData.ratingSum : 0;
    const prevCount = typeof currentData.reviewCount === 'number' ? currentData.reviewCount : 0;
    const authorName = (currentUser.displayName || currentUser.email || 'Homeowner')
      .trim()
      .slice(0, 80);

    const batch = writeBatch(db);
    batch.set(reviewRef, {
      electricianId,
      authorUid: currentUser.uid,
      authorName: authorName.length >= 2 ? authorName : 'Homeowner',
      rating: roundedRating,
      comment: comment.trim().slice(0, 500),
      createdAt: serverTimestamp(),
    });
    batch.update(electricianRef, {
      ratingSum: prevSum + roundedRating,
      reviewCount: prevCount + 1,
      lastReviewerUid: currentUser.uid,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${ELECTRICIANS_PATH}/${electricianId}/reviews/${currentUser.uid}`);
  }
}
