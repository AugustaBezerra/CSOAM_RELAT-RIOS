"use client";

import React, { useRef, useState, useMemo } from 'react';
import { 
  Download, 
  Image as ImageIcon, 
  ArrowLeft, 
  Printer, 
  CheckCircle, 
  Stethoscope, 
  HeartPulse, 
  Ear, 
  Users, 
  Calendar,
  Layers,
  ChevronDown
} from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { DailyReport } from '@/lib/types';
import { basePath } from '@/lib/constants';
import { computePrincipaisDemandas } from '@/lib/demandasAnalysis';
import { 
  getAvailableMonths, 
  aggregateMonthlyReport, 
  ConsolidatedMonthlyReport 
} from '@/lib/monthlyAggregation';

interface MonthlyReportViewProps {
  reports: DailyReport[];
  onBack: () => void;
  initialMonthKey?: string;
}

export const MonthlyReportView: React.FC<MonthlyReportViewProps> = ({ 
  reports, 
  onBack,
  initialMonthKey 
}) => {
  const printRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  // Lista de meses que possuem relatórios cadastrados
  const availableMonths = useMemo(() => getAvailableMonths(reports), [reports]);

  // Mês selecionado (padrão: o mês passado via prop, ou o primeiro disponível)
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(() => {
    if (initialMonthKey && availableMonths.some(m => m.key === initialMonthKey)) {
      return initialMonthKey;
    }
    return availableMonths[0]?.key || '';
  });

  // Relatório consolidado do mês selecionado
  const consolidatedReport: ConsolidatedMonthlyReport | null = useMemo(() => {
    if (!selectedMonthKey) return null;
    return aggregateMonthlyReport(reports, selectedMonthKey);
  }, [reports, selectedMonthKey]);

  if (!consolidatedReport) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm">
          <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-gray-800">Nenhum dado mensal encontrado</h2>
          <p className="text-sm text-gray-500 mt-1 mb-6">
            Não há relatórios arquivados para gerar o resumo mensal no momento.
          </p>
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 text-white font-bold text-sm shadow hover:bg-emerald-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar aos Relatórios</span>
          </button>
        </div>
      </div>
    );
  }

  // Totais calculados do mês
  const totalAtendimentos = 
    (Number(consolidatedReport.atendimentos.admissional) || 0) +
    (Number(consolidatedReport.atendimentos.periodico) || 0) +
    (Number(consolidatedReport.atendimentos.demissional) || 0) +
    (Number(consolidatedReport.atendimentos.mudancaRisco) || 0) +
    (Number(consolidatedReport.atendimentos.consulta) || 0) +
    (Number(consolidatedReport.atendimentos.retorno) || 0) +
    (Number(consolidatedReport.atendimentos.pcd) || 0) +
    (Number(consolidatedReport.atendimentos.consultas) || 0);

  const totalEnfermagem = 
    (Number(consolidatedReport.enfermagem.triagem) || 0) +
    (Number(consolidatedReport.enfermagem.acuidadeVisual) || 0) +
    (Number(consolidatedReport.enfermagem.raioX) || 0) +
    (Number(consolidatedReport.enfermagem.ergometrico) || 0) +
    (Number(consolidatedReport.enfermagem.ecg) || 0) +
    (Number(consolidatedReport.enfermagem.eeg) || 0) +
    (Number(consolidatedReport.enfermagem.espirometria) || 0) +
    (Number(consolidatedReport.enfermagem.dinamometria) || 0);

  const totalAudiometria = 
    (Number(consolidatedReport.audiometria.admissional) || 0) +
    (Number(consolidatedReport.audiometria.periodico) || 0) +
    (Number(consolidatedReport.audiometria.demissional) || 0) +
    (Number(consolidatedReport.audiometria.mudancaRisco) || 0) +
    (Number(consolidatedReport.audiometria.terceiro) || 0) +
    (Number(consolidatedReport.audiometria.terceirosPcd) || 0);

  const totalColetas = 
    (Number(consolidatedReport.coletas.ocupacional) || 0) +
    (Number(consolidatedReport.coletas.particular) || 0);

  const totalExames = 
    (Number(consolidatedReport.exames.sangue) || 0) +
    (Number(consolidatedReport.exames.acidos) || 0) +
    (Number(consolidatedReport.exames.epf) || 0) +
    (Number(consolidatedReport.exames.eas) || 0) +
    (Number(consolidatedReport.exames.coprocultura) || 0) +
    (Number(consolidatedReport.exames.toxicologico) || 0) +
    (Number(consolidatedReport.exames.baar) || 0) +
    (Number(consolidatedReport.exames.micologico) || 0) +
    (consolidatedReport.exames.outros?.reduce((acc, curr) => acc + (Number(curr.qtd) || 0), 0) || 0);

  const formatPct = (val: number, total: number) => {
    if (!total || total === 0) return '(0,0%)';
    return `(${((val / total) * 100).toFixed(1).replace('.', ',')}%)`;
  };

  const principaisDemandasTexto = computePrincipaisDemandas(consolidatedReport);

  // Funções de exportação
  const handleDownloadPDF = async () => {
    if (!printRef.current) return;
    setDownloading(true);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      const element = printRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc) => {
          const imgs = clonedDoc.querySelectorAll('img');
          imgs.forEach((img) => {
            img.style.display = 'inline-block';
          });
        }
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Relatorio_Mensal_CSOAM_${consolidatedReport.monthLabel.replace(/[\s/]/g, '_')}.pdf`);
    } catch (e) {
      console.error("PDF generation error:", e);
      alert("Erro ao gerar PDF.");
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadPNG = async () => {
    if (!printRef.current) return;
    setDownloading(true);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      const element = printRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc) => {
          const imgs = clonedDoc.querySelectorAll('img');
          imgs.forEach((img) => {
            img.style.display = 'inline-block';
          });
        }
      });
      const link = document.createElement('a');
      link.download = `Relatorio_Mensal_CSOAM_${consolidatedReport.monthLabel.replace(/[\s/]/g, '_')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (e) {
      console.error("PNG generation error:", e);
      alert("Erro ao gerar imagem.");
    } finally {
      setDownloading(false);
    }
  };

  // Fatias do gráfico de Atendimentos
  const atendimentosSlices = [
    { label: 'Admissional', value: Number(consolidatedReport.atendimentos.admissional) || 0, color: '#2563EB' },
    { label: 'Periódico', value: Number(consolidatedReport.atendimentos.periodico) || 0, color: '#16A34A' },
    { label: 'Demissional', value: Number(consolidatedReport.atendimentos.demissional) || 0, color: '#EA580C' },
    { label: 'Mud. Riscos Ocup.', value: Number(consolidatedReport.atendimentos.mudancaRisco) || 0, color: '#9333EA' },
    { label: 'Consulta', value: Number(consolidatedReport.atendimentos.consulta ?? consolidatedReport.atendimentos.consultas) || 0, color: '#0891B2' },
    { label: 'Retorno', value: Number(consolidatedReport.atendimentos.retorno) || 0, color: '#4F46E5' },
    { label: 'PCD', value: Number(consolidatedReport.atendimentos.pcd) || 0, color: '#D97706' },
  ];

  // Fatias do gráfico de Audiometria
  const audiometriaSlices = [
    { label: 'Admissional', value: Number(consolidatedReport.audiometria.admissional) || 0, color: '#2563EB' },
    { label: 'Periódico', value: Number(consolidatedReport.audiometria.periodico) || 0, color: '#16A34A' },
    { label: 'Demissional', value: Number(consolidatedReport.audiometria.demissional) || 0, color: '#EA580C' },
    { label: 'Mud. Riscos Ocup.', value: Number(consolidatedReport.audiometria.mudancaRisco) || 0, color: '#9333EA' },
    { label: 'Terceiro', value: Number(consolidatedReport.audiometria.terceiro) || 0, color: '#0D9488' },
    { label: 'Terceiros PCD', value: Number(consolidatedReport.audiometria.terceirosPcd) || 0, color: '#D97706' },
  ];

  // Helper para desenhar fatias de rosca em SVG
  const polarToCartesian = (cx: number, cy: number, r: number, angleInDegrees: number) => {
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
    return {
      x: Number((cx + r * Math.cos(angleInRadians)).toFixed(3)),
      y: Number((cy + r * Math.sin(angleInRadians)).toFixed(3)),
    };
  };

  const describeArc = (cx: number, cy: number, r: number, startAngle: number, endAngle: number) => {
    const start = polarToCartesian(cx, cy, r, startAngle);
    const end = polarToCartesian(cx, cy, r, endAngle);
    const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
    return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`;
  };

  const renderDonutSlices = (slices: { color: string; value: number }[], total: number) => {
    const radius = 13;
    const center = 18;
    const strokeWidth = 4.5;

    if (!total || total <= 0) {
      return (
        <circle
          cx={center}
          cy={center}
          r={radius}
          stroke="#E5E7EB"
          strokeWidth={strokeWidth}
          fill="none"
        />
      );
    }

    const validSlices = slices.filter(s => s.value > 0);

    if (validSlices.length === 0) {
      return (
        <circle
          cx={center}
          cy={center}
          r={radius}
          stroke="#E5E7EB"
          strokeWidth={strokeWidth}
          fill="none"
        />
      );
    }

    if (validSlices.length === 1) {
      return (
        <g>
          <circle
            cx={center}
            cy={center}
            r={radius}
            stroke="#F3F4F6"
            strokeWidth={strokeWidth}
            fill="none"
          />
          <circle
            cx={center}
            cy={center}
            r={radius}
            stroke={validSlices[0].color}
            strokeWidth={strokeWidth}
            fill="none"
          />
        </g>
      );
    }

    let currentAngle = 0;
    return (
      <g>
        <circle
          cx={center}
          cy={center}
          r={radius}
          stroke="#F3F4F6"
          strokeWidth={strokeWidth}
          fill="none"
        />
        {validSlices.map((slice, idx) => {
          const angleDelta = (slice.value / total) * 360;
          const startAngle = currentAngle;
          const endAngle = currentAngle + angleDelta;
          currentAngle = endAngle;

          const pathD = describeArc(center, center, radius, startAngle, endAngle);
          return (
            <path
              key={idx}
              d={pathD}
              stroke={slice.color}
              strokeWidth={strokeWidth}
              fill="none"
              strokeLinecap="butt"
            />
          );
        })}
      </g>
    );
  };

  // Divisão das empresas em 2 colunas
  const half = Math.ceil(consolidatedReport.empresas.length / 2);
  const empresasCol1 = consolidatedReport.empresas.slice(0, half);
  const empresasCol2 = consolidatedReport.empresas.slice(half);

  // Lista de procedimentos de enfermagem
  const enfermagemList = [
    { nome: 'Triagem', val: consolidatedReport.enfermagem.triagem, emoji: '👥' },
    { nome: 'Acuidade visual', val: consolidatedReport.enfermagem.acuidadeVisual, emoji: '👁️' },
    { nome: 'Raio-X', val: consolidatedReport.enfermagem.raioX, emoji: '🦴' },
    { nome: 'Ergométrico', val: consolidatedReport.enfermagem.ergometrico, emoji: '🏃' },
    { nome: 'ECG', val: consolidatedReport.enfermagem.ecg, emoji: '💓' },
    { nome: 'EEG', val: consolidatedReport.enfermagem.eeg, emoji: '🧠' },
    { nome: 'Espirometria', val: consolidatedReport.enfermagem.espirometria, emoji: '🫁' },
    { nome: 'Dinamometria', val: consolidatedReport.enfermagem.dinamometria, emoji: '✋' },
  ];
  const maxEnfermagemVal = Math.max(...enfermagemList.map(e => e.val), 1);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 font-sans">
      
      {/* BARRA SUPERIOR DE AÇÕES E SELEÇÃO DE MÊS */}
      <div className="no-print bg-white rounded-2xl p-4 shadow-sm border border-gray-200 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-xs font-bold hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar aos Relatórios</span>
          </button>

          {/* Seletor do Mês */}
          {availableMonths.length > 1 && (
            <div className="flex items-center gap-2 bg-emerald-50/70 border border-emerald-200/90 px-3 py-1.5 rounded-xl">
              <Calendar className="w-4 h-4 text-emerald-700" />
              <span className="text-xs font-bold text-gray-700">Mês:</span>
              <div className="relative">
                <select
                  value={selectedMonthKey}
                  onChange={(e) => setSelectedMonthKey(e.target.value)}
                  className="bg-white border border-emerald-300 text-emerald-950 text-xs font-extrabold rounded-lg px-2.5 py-1 pr-7 appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                >
                  {availableMonths.map(m => (
                    <option key={m.key} value={m.key}>
                      {m.label} ({m.count} dia{m.count > 1 ? 's' : ''})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-emerald-700 absolute right-2 top-2 pointer-events-none" />
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-xs font-bold hover:bg-gray-50 transition-colors"
            title="Imprimir diretamente em A4 Paisagem"
          >
            <Printer className="w-4 h-4 text-emerald-700" />
            <span>Imprimir (A4)</span>
          </button>

          <button
            onClick={handleDownloadPNG}
            disabled={downloading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-md shadow-emerald-700/20 transition-all active:scale-[0.98]"
          >
            <ImageIcon className="w-4 h-4" />
            <span>Baixar Imagem PNG</span>
          </button>

          <button
            onClick={handleDownloadPDF}
            disabled={downloading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all active:scale-[0.98]"
          >
            <Download className="w-4 h-4" />
            <span>{downloading ? 'Gerando...' : 'Baixar PDF (A4 Paisagem)'}</span>
          </button>
        </div>
      </div>

      {/* ÁREA DO RELATÓRIO EXECUTIVO MENSAL (CANVAS A4 PAISAGEM) */}
      <div className="overflow-x-auto pb-8 flex justify-center">
        <div 
          ref={printRef}
          id="csoam-print-area"
          style={{ 
            width: '1060px', 
            minHeight: '745px',
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}
          className="bg-white text-gray-900 p-6 shadow-2xl border border-gray-200 select-none flex flex-col justify-between leading-normal"
        >
          
          {/* 1. CABEÇALHO COMPLETO INSTITUCIONAL */}
          <div>
            <div className="flex items-center justify-between pb-3 gap-2">
              {/* Logos CSOAM & ASO */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="h-14 flex items-center justify-center">
                  <img 
                    src={`${basePath}/assets/logo.png`}
                    alt="Logo CSOAM" 
                    className="h-14 w-auto object-contain"
                    style={{ maxHeight: '54px', width: 'auto' }}
                  />
                </div>

                <div className="h-10 w-px bg-gray-300 mx-1" />

                <div className="flex items-center gap-1.5">
                  <span className="text-xl font-black text-[#006B35]">ASO</span>
                  <span className="text-[9px] text-gray-500 font-semibold leading-tight max-w-[75px]">AMAZON SAÚDE OCUPACIONAL</span>
                </div>
              </div>

              {/* Título Central */}
              <div className="text-center flex-1 px-2">
                <div className="inline-flex items-center gap-2">
                  <span className="text-emerald-700 text-xl font-black">📊</span>
                  <h2 className="text-xl font-black text-[#0B3C2A] tracking-wider uppercase whitespace-nowrap">
                    Relatório Mensal de Atendimentos
                  </h2>
                </div>
                <p className="text-xs text-gray-500 font-semibold mt-0.5">Produção Operacional Integrada • Consolidado Acumulado</p>
              </div>

              {/* Metadados Direita (Mês/Ano e Locação) */}
              <div className="flex flex-col items-end justify-center text-xs space-y-1.5 shrink-0 pl-2">
                <div className="flex items-center gap-2 text-gray-800 font-bold whitespace-nowrap bg-emerald-50/70 px-3 py-1 rounded-lg border border-emerald-200/80 shadow-2xs">
                  <span className="text-sm">📅</span>
                  <span>Período: <strong className="text-gray-900">{consolidatedReport.monthLabel}</strong> <span className="text-emerald-700 font-semibold">({consolidatedReport.totalDiasRegistrados} dia{consolidatedReport.totalDiasRegistrados > 1 ? 's' : ''})</span></span>
                </div>
                <div className="flex items-center gap-2 text-gray-800 font-bold whitespace-nowrap bg-emerald-50/70 px-3 py-1 rounded-lg border border-emerald-200/80 shadow-2xs">
                  <span className="text-sm">📍</span>
                  <span>Locação: <strong className="text-gray-900">{consolidatedReport.unidade || 'CSOAM – Matriz'}</strong></span>
                </div>
              </div>
            </div>

            {/* Fita Resumo do Mês */}
            <div className="relative mt-2 mb-3">
              <div className="h-4 bg-gradient-to-r from-[#006B35] via-[#8BCF27] to-[#1769D2] rounded-full opacity-90" />
              <div className="absolute -top-2 left-4 px-4 py-1 bg-[#006B35] text-white text-[11px] font-black rounded-full shadow-md tracking-wider leading-normal uppercase">
                RESUMO DO MÊS • {consolidatedReport.monthLabel}
              </div>
            </div>

            {/* 2. 5 CARTÕES KPI DO TOPO (TOTAIS CONSOLIDADOS DO MÊS) */}
            <div className="grid grid-cols-5 gap-3 mt-3">
              {/* Card 1 */}
              <div className="bg-white border-2 border-emerald-500 rounded-2xl p-3 flex items-center gap-2.5 shadow-sm">
                <div className="w-10 h-10 rounded-full bg-emerald-700 text-white flex items-center justify-center text-lg font-bold shrink-0 shadow">
                  👥
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-2xl font-black text-[#0B3C2A] leading-none mb-1">{totalAtendimentos}</div>
                  <div className="text-[10px] font-bold text-gray-700 leading-normal whitespace-nowrap overflow-visible">Atendimentos no Mês</div>
                </div>
              </div>

              {/* Card 2 */}
              <div className="bg-white border-2 border-emerald-500 rounded-2xl p-3 flex items-center gap-2.5 shadow-sm">
                <div className="w-10 h-10 rounded-full bg-emerald-700 text-white flex items-center justify-center text-lg font-bold shrink-0 shadow">
                  🩺
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-2xl font-black text-[#0B3C2A] leading-none mb-1">{totalEnfermagem}</div>
                  <div className="text-[10px] font-bold text-gray-700 leading-normal whitespace-nowrap overflow-visible">Serviços Enfermagem</div>
                </div>
              </div>

              {/* Card 3 */}
              <div className="bg-white border-2 border-emerald-500 rounded-2xl p-3 flex items-center gap-2.5 shadow-sm">
                <div className="w-10 h-10 rounded-full bg-emerald-700 text-white flex items-center justify-center text-lg font-bold shrink-0 shadow">
                  👂
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-2xl font-black text-[#0B3C2A] leading-none mb-1">{totalAudiometria}</div>
                  <div className="text-[10px] font-bold text-gray-700 leading-normal whitespace-nowrap overflow-visible">Audiometrias no Mês</div>
                </div>
              </div>

              {/* Card 4 */}
              <div className="bg-white border-2 border-emerald-500 rounded-2xl p-3 flex items-center gap-2.5 shadow-sm">
                <div className="w-10 h-10 rounded-full bg-emerald-700 text-white flex items-center justify-center text-lg font-bold shrink-0 shadow">
                  🧪
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-2xl font-black text-[#0B3C2A] leading-none mb-1">{totalColetas}</div>
                  <div className="text-[10px] font-bold text-gray-700 leading-normal whitespace-nowrap overflow-visible">Coletas no Mês</div>
                </div>
              </div>

              {/* Card 5 */}
              <div className="bg-white border-2 border-emerald-500 rounded-2xl p-3 flex items-center gap-2.5 shadow-sm">
                <div className="w-10 h-10 rounded-full bg-emerald-700 text-white flex items-center justify-center text-lg font-bold shrink-0 shadow">
                  🔬
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-2xl font-black text-[#0B3C2A] leading-none mb-1">{totalExames}</div>
                  <div className="text-[10px] font-bold text-gray-700 leading-normal whitespace-nowrap overflow-visible">Exames no Mês</div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. SEÇÃO DO MEIO (3 BLOCOS PRINCIPAIS) */}
          <div className="grid grid-cols-12 gap-3 my-3">
            
            {/* BLOCO 1: ATENDIMENTOS OCUPACIONAIS (Cols 4) */}
            <div className="col-span-4 border border-emerald-300 rounded-2xl p-2.5 bg-white flex flex-col justify-between shadow-sm">
              <div>
                <div className="bg-[#006B35] text-white px-3 py-1 rounded-xl flex items-center gap-2 mb-2 shadow-sm">
                  <Stethoscope className="w-4 h-4 text-[#8BCF27]" />
                  <span className="text-[11px] font-black tracking-wide uppercase">Atendimentos Ocupacionais</span>
                </div>

                <div className="flex items-center gap-2 mt-2">
                  {/* Gráfico Donut SVG */}
                  <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                    <svg className="w-24 h-24" viewBox="0 0 36 36">
                      {renderDonutSlices(atendimentosSlices, totalAtendimentos)}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                      <span className="text-sm font-black text-gray-900 leading-none">{totalAtendimentos}</span>
                      <span className="text-[8px] font-bold text-gray-500 uppercase tracking-tighter mt-0.5">Total Mês</span>
                    </div>
                  </div>

                  {/* Tabela de Valores */}
                  <div className="flex-1 text-[10px] space-y-0.5">
                    <div className="flex justify-between items-center py-0.5 border-b border-gray-50">
                      <span className="flex items-center gap-1 font-medium text-gray-800 whitespace-nowrap overflow-visible leading-normal" title="Admissional">
                        <span className="w-1.5 h-1.5 rounded-sm bg-blue-600 inline-block shrink-0" />
                        Admissional:
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-bold text-gray-900 leading-normal">{consolidatedReport.atendimentos.admissional}</span>
                        <span className="text-[9px] text-gray-500 font-semibold leading-normal">{formatPct(consolidatedReport.atendimentos.admissional, totalAtendimentos)}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-0.5 border-b border-gray-50">
                      <span className="flex items-center gap-1 font-medium text-gray-800 whitespace-nowrap overflow-visible leading-normal" title="Periódico">
                        <span className="w-1.5 h-1.5 rounded-sm bg-emerald-600 inline-block shrink-0" />
                        Periódico:
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-bold text-gray-900 leading-normal">{consolidatedReport.atendimentos.periodico}</span>
                        <span className="text-[9px] text-gray-500 font-semibold leading-normal">{formatPct(consolidatedReport.atendimentos.periodico, totalAtendimentos)}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-0.5 border-b border-gray-50">
                      <span className="flex items-center gap-1 font-medium text-gray-800 whitespace-nowrap overflow-visible leading-normal" title="Demissional">
                        <span className="w-1.5 h-1.5 rounded-sm bg-orange-500 inline-block shrink-0" />
                        Demissional:
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-bold text-gray-900 leading-normal">{consolidatedReport.atendimentos.demissional}</span>
                        <span className="text-[9px] text-gray-500 font-semibold leading-normal">{formatPct(consolidatedReport.atendimentos.demissional, totalAtendimentos)}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-0.5 border-b border-gray-50">
                      <span className="flex items-center gap-1 font-medium text-gray-800 whitespace-nowrap overflow-visible leading-normal" title="Mudanças dos Riscos Ocupacionais">
                        <span className="w-1.5 h-1.5 rounded-sm bg-purple-600 inline-block shrink-0" />
                        Mud. Riscos Ocup.:
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-bold text-gray-900 leading-normal">{consolidatedReport.atendimentos.mudancaRisco ?? 0}</span>
                        <span className="text-[9px] text-gray-500 font-semibold leading-normal">{formatPct(consolidatedReport.atendimentos.mudancaRisco ?? 0, totalAtendimentos)}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-0.5 border-b border-gray-50">
                      <span className="flex items-center gap-1 font-medium text-gray-800 whitespace-nowrap overflow-visible leading-normal" title="Consulta">
                        <span className="w-1.5 h-1.5 rounded-sm bg-cyan-600 inline-block shrink-0" />
                        Consulta:
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-bold text-gray-900 leading-normal">{consolidatedReport.atendimentos.consulta ?? consolidatedReport.atendimentos.consultas ?? 0}</span>
                        <span className="text-[9px] text-gray-500 font-semibold leading-normal">{formatPct(consolidatedReport.atendimentos.consulta ?? consolidatedReport.atendimentos.consultas ?? 0, totalAtendimentos)}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-0.5 border-b border-gray-50">
                      <span className="flex items-center gap-1 font-medium text-gray-800 whitespace-nowrap overflow-visible leading-normal" title="Retorno">
                        <span className="w-1.5 h-1.5 rounded-sm bg-indigo-500 inline-block shrink-0" />
                        Retorno:
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-bold text-gray-900 leading-normal">{consolidatedReport.atendimentos.retorno ?? 0}</span>
                        <span className="text-[9px] text-gray-500 font-semibold leading-normal">{formatPct(consolidatedReport.atendimentos.retorno ?? 0, totalAtendimentos)}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-0.5">
                      <span className="flex items-center gap-1 font-medium text-gray-800 whitespace-nowrap overflow-visible leading-normal" title="PCD">
                        <span className="w-1.5 h-1.5 rounded-sm bg-amber-600 inline-block shrink-0" />
                        PCD:
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-bold text-gray-900 leading-normal">{consolidatedReport.atendimentos.pcd ?? 0}</span>
                        <span className="text-[9px] text-gray-500 font-semibold leading-normal">{formatPct(consolidatedReport.atendimentos.pcd ?? 0, totalAtendimentos)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Total Pill */}
              <div className="mt-2 py-2 px-3 rounded-lg bg-emerald-100/80 border border-emerald-300 flex justify-between items-center text-xs font-black text-emerald-900 leading-normal">
                <span className="leading-normal py-0.5">Total Atendimentos no Mês</span>
                <span className="leading-normal py-0.5">{totalAtendimentos}</span>
              </div>
            </div>

            {/* BLOCO 2: SERVIÇOS DE ENFERMAGEM (Cols 4) */}
            <div className="col-span-4 border border-emerald-300 rounded-2xl p-2.5 bg-white flex flex-col justify-between shadow-sm">
              <div>
                <div className="bg-[#006B35] text-white px-3 py-1 rounded-xl flex items-center gap-2 mb-2 shadow-sm">
                  <HeartPulse className="w-4 h-4 text-[#8BCF27]" />
                  <span className="text-[11px] font-black tracking-wide uppercase">Serviços de Enfermagem</span>
                </div>

                <div className="flex gap-2 mt-2">
                  {/* Lista com Barras Azuis */}
                  <div className="flex-1 space-y-1">
                    {enfermagemList.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-[10px]">
                        <div className="flex items-center gap-1 text-gray-800 w-28 whitespace-nowrap font-medium leading-normal overflow-visible">
                          <span>{item.emoji}</span>
                          <span>{item.nome}</span>
                        </div>
                        <div className="flex-1 mx-2 h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-blue-600 rounded-full" 
                            style={{ width: `${(item.val / maxEnfermagemVal) * 100}%` }}
                          />
                        </div>
                        <span className="font-bold text-gray-900 w-6 text-right leading-normal">{item.val}</span>
                      </div>
                    ))}
                  </div>

                  {/* Card Total de Serviços Lateral */}
                  <div className="w-24 rounded-xl bg-emerald-50/70 border border-emerald-200 p-2 flex flex-col items-center justify-center text-center">
                    <span className="text-[9px] font-bold text-emerald-800 uppercase">Total no Mês</span>
                    <span className="text-2xl font-black text-emerald-900 my-1">{totalEnfermagem}</span>
                    <span className="text-[8px] text-gray-500 leading-tight">Procedimentos Acumulados</span>
                  </div>
                </div>
              </div>
            </div>

            {/* BLOCO 3: AUDIOMETRIA OCUPACIONAL (Cols 4) */}
            <div className="col-span-4 border border-emerald-300 rounded-2xl p-2.5 bg-white flex flex-col justify-between shadow-sm">
              <div>
                <div className="bg-[#006B35] text-white px-3 py-1 rounded-xl flex items-center gap-2 mb-2 shadow-sm">
                  <Ear className="w-4 h-4 text-[#8BCF27]" />
                  <span className="text-[11px] font-black tracking-wide uppercase">Audiometria Ocupacional</span>
                </div>

                <div className="flex items-center gap-2 mt-2">
                  {/* Gráfico Donut SVG */}
                  <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                    <svg className="w-24 h-24" viewBox="0 0 36 36">
                      {renderDonutSlices(audiometriaSlices, totalAudiometria)}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                      <span className="text-sm font-black text-gray-900 leading-none">{totalAudiometria}</span>
                      <span className="text-[8px] font-bold text-gray-500 uppercase tracking-tighter mt-0.5">Total Mês</span>
                    </div>
                  </div>

                  {/* Tabela de Valores */}
                  <div className="flex-1 text-[10px] space-y-0.5">
                    <div className="flex justify-between items-center py-0.5 border-b border-gray-50">
                      <span className="flex items-center gap-1 font-medium text-gray-800 whitespace-nowrap overflow-visible leading-normal" title="Admissional">
                        <span className="w-1.5 h-1.5 rounded-sm bg-blue-600 inline-block shrink-0" />
                        Admissional:
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-bold text-gray-900 leading-normal">{consolidatedReport.audiometria.admissional}</span>
                        <span className="text-[9px] text-gray-500 font-semibold leading-normal">{formatPct(consolidatedReport.audiometria.admissional, totalAudiometria)}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-0.5 border-b border-gray-50">
                      <span className="flex items-center gap-1 font-medium text-gray-800 whitespace-nowrap overflow-visible leading-normal" title="Periódico">
                        <span className="w-1.5 h-1.5 rounded-sm bg-emerald-600 inline-block shrink-0" />
                        Periódico:
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-bold text-gray-900 leading-normal">{consolidatedReport.audiometria.periodico}</span>
                        <span className="text-[9px] text-gray-500 font-semibold leading-normal">{formatPct(consolidatedReport.audiometria.periodico, totalAudiometria)}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-0.5 border-b border-gray-50">
                      <span className="flex items-center gap-1 font-medium text-gray-800 whitespace-nowrap overflow-visible leading-normal" title="Demissional">
                        <span className="w-1.5 h-1.5 rounded-sm bg-orange-500 inline-block shrink-0" />
                        Demissional:
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-bold text-gray-900 leading-normal">{consolidatedReport.audiometria.demissional}</span>
                        <span className="text-[9px] text-gray-500 font-semibold leading-normal">{formatPct(consolidatedReport.audiometria.demissional, totalAudiometria)}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-0.5 border-b border-gray-50">
                      <span className="flex items-center gap-1 font-medium text-gray-800 whitespace-nowrap overflow-visible leading-normal" title="Mudanças de Riscos Ocupacionais">
                        <span className="w-1.5 h-1.5 rounded-sm bg-purple-600 inline-block shrink-0" />
                        Mud. Riscos Ocup.:
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-bold text-gray-900 leading-normal">{consolidatedReport.audiometria.mudancaRisco ?? 0}</span>
                        <span className="text-[9px] text-gray-500 font-semibold leading-normal">{formatPct(consolidatedReport.audiometria.mudancaRisco ?? 0, totalAudiometria)}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-0.5 border-b border-gray-50">
                      <span className="flex items-center gap-1 font-medium text-gray-800 whitespace-nowrap overflow-visible leading-normal" title="Terceiro">
                        <span className="w-1.5 h-1.5 rounded-sm bg-teal-600 inline-block shrink-0" />
                        Terceiro:
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-bold text-gray-900 leading-normal">{consolidatedReport.audiometria.terceiro ?? 0}</span>
                        <span className="text-[9px] text-gray-500 font-semibold leading-normal">{formatPct(consolidatedReport.audiometria.terceiro ?? 0, totalAudiometria)}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-0.5">
                      <span className="flex items-center gap-1 font-medium text-gray-800 whitespace-nowrap overflow-visible leading-normal" title="Terceiros PCD">
                        <span className="w-1.5 h-1.5 rounded-sm bg-amber-600 inline-block shrink-0" />
                        Terceiros PCD:
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-bold text-gray-900 leading-normal">{consolidatedReport.audiometria.terceirosPcd ?? 0}</span>
                        <span className="text-[9px] text-gray-500 font-semibold leading-normal">{formatPct(consolidatedReport.audiometria.terceirosPcd ?? 0, totalAudiometria)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Total Pill */}
              <div className="mt-2 py-2 px-3 rounded-lg bg-emerald-100/80 border border-emerald-300 flex justify-between items-center text-xs font-black text-emerald-900 leading-normal">
                <span className="leading-normal py-0.5">Total Audiometrias no Mês</span>
                <span className="leading-normal py-0.5">{totalAudiometria}</span>
              </div>
            </div>

          </div>

          {/* 4. SEÇÃO INFERIOR: LABORATÓRIO, EMPRESAS E OBSERVAÇÕES */}
          <div className="grid grid-cols-12 gap-3 mb-2">
            
            {/* Bloco Laboratório (Coletas e Exames) - Cols 4 */}
            <div className="col-span-4 border border-emerald-300 rounded-2xl p-2.5 bg-white text-[10px]">
              <div className="grid grid-cols-2 gap-2">
                {/* Coluna Coletas */}
                <div>
                  <div className="bg-[#006B35] text-white px-2 py-1 rounded-lg text-center font-bold mb-1.5 leading-normal">
                    LABORATÓRIO
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between border-b border-gray-100 pb-0.5">
                      <span className="text-gray-700 leading-normal">Coletas - Ocupac.</span>
                      <span className="font-bold text-gray-900 leading-normal">{consolidatedReport.coletas.ocupacional}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-0.5">
                      <span className="text-gray-700 leading-normal">Coletas - Partic.</span>
                      <span className="font-bold text-gray-900 leading-normal">{consolidatedReport.coletas.particular}</span>
                    </div>
                    <div className="py-1.5 px-2 rounded-lg bg-emerald-100 font-bold text-emerald-900 flex justify-between mt-2 leading-normal">
                      <span className="leading-normal py-0.5">Total Coletas</span>
                      <span className="leading-normal py-0.5">{totalColetas}</span>
                    </div>
                  </div>
                </div>

                {/* Coluna Exames */}
                <div>
                  <div className="bg-[#008C45] text-white px-2 py-1 rounded-lg text-center font-bold mb-1.5 leading-normal">
                    Exames Realizados
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex justify-between"><span>Sangue</span><span className="font-bold">{consolidatedReport.exames.sangue}</span></div>
                    <div className="flex justify-between"><span>Ácidos (urina)</span><span className="font-bold">{consolidatedReport.exames.acidos}</span></div>
                    <div className="flex justify-between"><span>EPF</span><span className="font-bold">{consolidatedReport.exames.epf}</span></div>
                    <div className="flex justify-between"><span>EAS</span><span className="font-bold">{consolidatedReport.exames.eas}</span></div>
                    <div className="flex justify-between"><span>Coprocultura</span><span className="font-bold">{consolidatedReport.exames.coprocultura}</span></div>
                    <div className="py-1.5 px-2 rounded-lg bg-emerald-100 font-bold text-emerald-900 flex justify-between mt-1 leading-normal">
                      <span className="leading-normal py-0.5">Total Exames</span>
                      <span className="leading-normal py-0.5">{totalExames}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bloco Empresas Atendidas no Mês - Cols 4 */}
            <div className="col-span-4 border border-emerald-300 rounded-2xl p-2.5 bg-white text-[10px] flex flex-col justify-between">
              <div>
                <div className="bg-[#006B35] text-white px-2 py-1 rounded-lg text-center font-bold mb-1.5 flex items-center justify-center gap-1 leading-normal">
                  <span>🏢</span>
                  <span className="leading-normal">EMPRESAS NO MÊS ({consolidatedReport.empresas.length})</span>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-1 max-h-[135px] overflow-hidden">
                  <div className="space-y-0.5">
                    {empresasCol1.slice(0, 7).map(e => (
                      <div key={e.id} className="flex justify-between border-b border-gray-50 pb-0.5">
                        <span className="text-gray-800 truncate max-w-[95px] leading-normal py-0.5" title={e.nome}>{e.nome}</span>
                        <span className="font-bold text-gray-900 leading-normal">{e.qtd}</span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-0.5">
                    {empresasCol2.slice(0, 7).map(e => (
                      <div key={e.id} className="flex justify-between border-b border-gray-50 pb-0.5">
                        <span className="text-gray-800 truncate max-w-[95px] leading-normal py-0.5" title={e.nome}>{e.nome}</span>
                        <span className="font-bold text-gray-900 leading-normal">{e.qtd}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="py-2 px-2.5 rounded-lg bg-emerald-100 font-bold text-emerald-900 text-center text-[10px] mt-1 leading-normal">
                <span className="leading-normal inline-block">Total de Empresas Atendidas: {consolidatedReport.empresas.length}</span>
              </div>
            </div>

            {/* Bloco Observações / Destaques do Mês - Cols 4 */}
            <div className="col-span-4 border border-emerald-300 rounded-2xl p-2.5 bg-white text-[10px] flex flex-col justify-between">
              <div>
                <div className="bg-[#006B35] text-white px-2 py-1.5 rounded-lg text-center font-bold mb-1.5 flex items-center justify-center gap-1 leading-normal">
                  <Layers className="w-3.5 h-3.5 text-[#8BCF27]" />
                  <span className="leading-normal inline-block">DESTAQUES CONSOLIDADOS DO MÊS</span>
                </div>

                <div className="space-y-1 text-gray-800 py-1 leading-snug">
                  {consolidatedReport.observacoes.split('\n').filter(Boolean).map((line, idx) => (
                    <div key={idx} className="border-b border-gray-100 pb-0.5 leading-normal">
                      {line.startsWith('•') ? line : `• ${line}`}
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-2 rounded-lg bg-emerald-50 text-[9px] text-emerald-950 font-medium border border-emerald-200 mt-1">
                <strong>{consolidatedReport.totalDiasRegistrados} dia(s)</strong> de dados consolidados com sucesso em {consolidatedReport.monthLabel}.
              </div>
            </div>

          </div>

          {/* 5. RODAPÉ OFICIAL: ANÁLISE DO MÊS & EQUIPE RESPONSÁVEL */}
          <div className="space-y-1.5 mt-1">
            {/* Faixa Análise do Mês */}
            <div className="border border-emerald-200 rounded-xl px-3 py-1.5 bg-gradient-to-r from-emerald-50/90 via-white to-emerald-50/90 flex items-center justify-between text-[9px] text-gray-700 leading-normal">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-[#006B35] text-white text-[9px] font-black uppercase tracking-wide leading-normal inline-block">
                  📈 ANÁLISE DO MÊS
                </span>
                <span className="flex items-center gap-1 font-medium leading-normal">
                  <CheckCircle className="w-3 h-3 text-emerald-600 inline shrink-0" />
                  Produção consolidada do mês dentro da capacidade operacional.
                </span>
                <span className="text-gray-300">•</span>
                <span className="flex items-center gap-1 font-medium leading-normal">
                  <CheckCircle className="w-3 h-3 text-emerald-600 inline shrink-0" />
                  Principais demandas do mês: {principaisDemandasTexto}
                </span>
              </div>
              <span className="text-emerald-800 font-bold text-[9px] leading-normal">
                {consolidatedReport.unidade} • {consolidatedReport.monthLabel} • {consolidatedReport.totalDiasRegistrados} dia(s) computado(s)
              </span>
            </div>

            {/* TABELA OFICIAL DA EQUIPE RESPONSÁVEL PELOS REGISTROS */}
            <div className="border border-[#006B35] rounded-xl overflow-hidden bg-white shadow-xs">
              <div className="grid grid-cols-12 divide-x divide-emerald-200 text-[10px]">
                
                {/* Título da Seção */}
                <div className="col-span-3 bg-[#006B35] text-white p-2.5 flex items-center justify-center gap-2 text-center">
                  <Users className="w-4 h-4 text-[#8BCF27] shrink-0" />
                  <div className="font-black tracking-tight text-[9px] leading-normal uppercase">
                    <span>EQUIPE RESPONSÁVEL</span><br />
                    <span className="text-[#8BCF27]">PELOS REGISTROS</span>
                  </div>
                </div>

                {/* Coluna 1: Medicina Ocupacional */}
                <div className="col-span-3 flex flex-col justify-between">
                  <div className="bg-emerald-50/80 text-[#006B35] font-bold text-center py-1.5 border-b border-emerald-200 text-[9px] flex items-center justify-center gap-1 leading-normal">
                    <Stethoscope className="w-3 h-3 text-emerald-700 shrink-0" />
                    <span className="leading-normal">Medicina Ocupacional</span>
                  </div>
                  <div className="py-2 px-1 text-center flex-1 flex flex-col justify-center">
                    <div className="font-black text-gray-900 leading-normal text-[10px] pb-0.5">Dr. Cleverson Redivo & Dra. Jessica Yasmin</div>
                    <div className="text-[8px] text-gray-500 font-medium leading-normal">Médicos Examinadores / Coord.</div>
                  </div>
                </div>

                {/* Coluna 2: Enfermagem */}
                <div className="col-span-2 flex flex-col justify-between">
                  <div className="bg-emerald-50/80 text-[#006B35] font-bold text-center py-1.5 border-b border-emerald-200 text-[9px] flex items-center justify-center gap-1 leading-normal">
                    <HeartPulse className="w-3 h-3 text-emerald-700 shrink-0" />
                    <span className="leading-normal">Enfermagem</span>
                  </div>
                  <div className="py-2 px-1 text-center flex-1 flex flex-col justify-center">
                    <div className="font-black text-gray-900 leading-normal text-[10px] pb-0.5">TET: Rosineide Souza</div>
                    <div className="text-[8px] text-gray-500 font-medium leading-normal">COREN: 385.633</div>
                  </div>
                </div>

                {/* Coluna 3: Fonoaudiologia */}
                <div className="col-span-2 flex flex-col justify-between">
                  <div className="bg-emerald-50/80 text-[#006B35] font-bold text-center py-1.5 border-b border-emerald-200 text-[9px] flex items-center justify-center gap-1 leading-normal">
                    <Ear className="w-3 h-3 text-emerald-700 shrink-0" />
                    <span className="leading-normal">Fonoaudiologia</span>
                  </div>
                  <div className="py-2 px-1 text-center flex-1 flex flex-col justify-center">
                    {(() => {
                      const fonoNome = consolidatedReport.fonoaudiologia !== undefined ? consolidatedReport.fonoaudiologia.trim() : 'Fga. Elise Beatriz';
                      return (
                        <>
                          <div className="font-black text-gray-900 leading-normal text-[10px] pb-0.5 min-h-[15px]">
                            {fonoNome}
                          </div>
                          {fonoNome === 'Fga. Elise Beatriz' && (
                            <div className="text-[8px] text-gray-500 font-medium leading-normal">CRFa: 9-2207</div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* Coluna 4: Laboratório (Biomédica) */}
                <div className="col-span-2 flex flex-col justify-between">
                  <div className="bg-emerald-50/80 text-[#006B35] font-bold text-center py-1.5 border-b border-emerald-200 text-[9px] flex items-center justify-center gap-1 leading-normal">
                    <span className="text-[9px]">🔬</span>
                    <span className="leading-normal">Laboratório (Biomédica)</span>
                  </div>
                  <div className="py-2 px-1 text-center flex-1 flex flex-col justify-center">
                    <div className="font-black text-gray-900 leading-normal text-[10px] pb-0.5">Maria Elcila</div>
                    <div className="text-[8px] text-gray-500 font-medium leading-normal">CRBM: 8345</div>
                  </div>
                </div>

              </div>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
};
