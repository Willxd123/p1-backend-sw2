import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { Response } from 'express';

@Injectable()
export class EventoAlertaExportService {
  async exportToExcel(res: Response, data: any[]) {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Incidentes');

    // Columnas: timestamp, canal, nivel_max, duracion_minutos, suscriptores_notificados, estado_envio
    worksheet.columns = [
      { header: 'Timestamp (ISO 8601)', key: 'timestamp', width: 25 },
      { header: 'Canal', key: 'canal', width: 20 },
      { header: 'Nivel Máx (%)', key: 'nivel_max', width: 15 },
      { header: 'Duración (Min)', key: 'duracion', width: 15 },
      { header: 'Notificados', key: 'notificados', width: 15 },
      { header: 'Estado Envío', key: 'estado', width: 30 },
    ];

    // Estilo para el header
    const headerRow = worksheet.getRow(1);
    headerRow.height = 30; // Más espacio a lo alto

    // Aplicar estilo celda por celda en el header para que el fondo no sea infinito
    worksheet.columns.forEach((col, index) => {
      const cell = headerRow.getCell(index + 1);
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }; // Blanco
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1C3766' }, // #1c3766
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });

    data.forEach(item => {
      const row = worksheet.addRow({
        timestamp: item.timestampInicio ? new Date(item.timestampInicio).toISOString() : '',
        canal: item.sensor?.nombreCanal || item.sensorId,
        nivel_max: item.nivelAlcanzadoPct,
        duracion: item.duracionMinutos || 0,
        notificados: item.notificacionesCount || 0,
        estado: this.consolidateStatus(item.notificaciones),
      });

      // Estilo para las celdas: centrada y alineación al medio
      row.eachCell((cell) => {
        cell.font = { color: { argb: 'FF000000' } }; // Negro
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      });
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=SIAT_incidentes_${new Date().toISOString().split('T')[0]}.xlsx`,
    );

    await workbook.xlsx.write(res);
    res.end();
  }

  private consolidateStatus(notifs: any[]): string {
    if (!notifs || notifs.length === 0) return 'Ninguno';
    const sents = notifs.filter(n => n.estadoEnvio === 'enviada').length;
    const fails = notifs.filter(n => n.estadoEnvio === 'fallida').length;
    return `Enviados: ${sents}, Fallidos: ${fails}`;
  }
}
