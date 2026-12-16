import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartConfiguration } from 'chart.js';

import { EnergyApi } from './services/energy-api';
import { ProductionResponse } from './models/production';

type LoadState = 'loading' | 'success' | 'error';

const SOURCE_COLORS: Record<string, string> = {
  Speicherkraft: '#1e3a5f',
  Flusskraft: '#2b7bb9',
  Kernkraft: '#c2410c',
  Photovoltaik: '#d99a00',
  Wind: '#4f9a92',
  Thermische: '#8c6d5a',
};
const FALLBACK_COLOR = '#8a8f98';

const MUTED = '#6b7079';
const GRID = 'rgba(31, 35, 40, 0.08)';
const MONO = "Menlo, Consolas, 'Courier New', monospace";
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";

Chart.defaults.font.family = SANS;

@Component({
  selector: 'app-root',
  imports: [BaseChartDirective, DecimalPipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private api = inject(EnergyApi);

  state = signal<LoadState>('loading');
  production = signal<ProductionResponse | null>(null);
  errorMessage = signal('');

  dateRange = computed(() => {
    const points = this.production()?.data ?? [];
    if (points.length === 0) {
      return '';
    }
    const first = this.swissDate(points[0].date);
    const last = this.swissDate(points[points.length - 1].date);
    return `${first} bis ${last}`;
  });

  chartData = computed<ChartConfiguration<'line'>['data']>(() => {
    const points = this.production()?.data ?? [];
    const dates = [...new Set(points.map((p) => p.date))];
    const sources = [...new Set(points.map((p) => p.energy_source))];
    const values = new Map(points.map((p) => [`${p.date}|${p.energy_source}`, p.value]));

    return {
      labels: dates.map((d) => this.swissDate(d)),
      datasets: sources.map((source) => {
        const color = this.colorFor(source);
        return {
          label: source,
          data: dates.map((d) => values.get(`${d}|${source}`) ?? null),
          borderColor: color,
          backgroundColor: color,
          borderWidth: 2,
          tension: 0.2,
          pointRadius: 0,
          pointHoverRadius: 3,
        };
      }),
    };
  });

  chartOptions = computed<ChartConfiguration<'line'>['options']>(() => {
    const unit = this.production()?.unit;
    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { boxWidth: 12, boxHeight: 12, padding: 16, color: '#4a5058' },
        },
        tooltip: {
          cornerRadius: 0,
          backgroundColor: '#1f2328',
          titleFont: { family: MONO },
          bodyFont: { family: MONO },
          itemSort: (a, b) => (b.parsed.y ?? 0) - (a.parsed.y ?? 0),
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { color: GRID },
          ticks: { color: MUTED, font: { family: MONO, size: 11 }, maxRotation: 0, autoSkipPadding: 16 },
          title: { display: true, text: 'Datum', color: MUTED },
        },
        y: {
          beginAtZero: true,
          grid: { color: GRID },
          border: { display: false },
          ticks: { color: MUTED, font: { family: MONO, size: 11 } },
          title: { display: true, text: unit ? `Produktion (${unit})` : 'Produktion', color: MUTED },
        },
      },
    };
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.state.set('loading');
    this.api.getProduction().subscribe({
      next: (response) => {
        this.production.set(response);
        this.state.set('success');
      },
      error: (err: HttpErrorResponse) => {
        this.errorMessage.set(this.describeError(err));
        this.state.set('error');
      },
    });
  }

  colorFor(source: string): string {
    return SOURCE_COLORS[source] ?? FALLBACK_COLOR;
  }

  swissDate(isoDate: string): string {
    const [year, month, day] = isoDate.split('-');
    return `${day}.${month}.${year}`;
  }

  private describeError(err: HttpErrorResponse): string {
    if (err.status === 0) {
      return 'Das Backend ist nicht erreichbar. Läuft es auf Port 8000?';
    }
    if (err.status === 504) {
      return 'Die Datenquelle hat nicht rechtzeitig geantwortet (HTTP 504).';
    }
    if (err.status === 502) {
      return 'Die Datenquelle ist nicht verfügbar oder hat ungültige Daten geschickt (HTTP 502).';
    }
    return `Das Backend hat einen Fehler gemeldet (HTTP ${err.status}).`;
  }
}
