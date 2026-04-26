import * as admin from 'firebase-admin';
import { Injectable, Logger } from '@nestjs/common';
import * as path from 'path';

@Injectable()
export class FirebaseProvider {
  private readonly logger = new Logger(FirebaseProvider.name);

  constructor() {
    this.initFirebase();
  }

  private initFirebase() {
    try {
      // Usar el JSON proporcionado por el usuario
      const serviceAccountPath = path.resolve(
        __dirname,
        '../../../../prevencion-drenaje-firebase-adminsdk-fbsvc-6be4ce05f8.json',
      );

      if (!admin.apps.length) {
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccountPath),
        });
        this.logger.log('Firebase Admin SDK inicializado exitosamente.');
      }
    } catch (error) {
      this.logger.error('Error al inicializar Firebase Admin SDK', error);
    }
  }

  get messaging() {
    return admin.messaging();
  }
}
