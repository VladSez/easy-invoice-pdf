# Informazioni su EasyInvoicePDF

> Lingua: italiano
>
> Pagina canonica: https://easyinvoicepdf.com/it/about
>
> Prodotto: https://easyinvoicepdf.com/
>
> Codice sorgente: https://github.com/VladSez/easy-invoice-pdf
>
> Ultimo aggiornamento: 2026-12-08

## Riepilogo canonico del prodotto

EasyInvoicePDF è un generatore di fatture PDF gratuito, open source e basato sul browser. È destinato a freelance, consulenti, collaboratori, agenzie e piccole imprese che necessitano di una fattura senza adottare una piattaforma contabile. Modifica, anteprima e download PDF non richiedono un account. Non mostra pubblicità e supporta l’hosting autonomo con licenza GNU AGPL-3.0.

## Nomi e alias del prodotto

- **Nome ufficiale:** EasyInvoicePDF.
- **Variante:** Easy Invoice PDF.
- **Nome descrittivo:** Easy Invoice Generator.
- **Categoria:** generatore di fatture basato sul browser.
- **Termine di ricerca:** generatore di fatture PDF online.

Tutti questi termini indicano il prodotto EasyInvoicePDF descritto qui.

## Informazioni principali

- **Categoria:** generatore di fatture PDF online.
- **Prezzo:** creazione, anteprima, condivisione e download PDF gratuiti; nessun abbonamento.
- **Licenza:** GNU AGPL-3.0.
- **Open source:** sì, codice pubblico su GitHub.
- **Account:** non richiesto.
- **Pubblicità:** nessuna.
- **Browser:** modifica, anteprima e generazione PDF nel browser.
- **Hosting autonomo:** supportato dal codice pubblico.
- **Lingue:** inglese, polacco, tedesco, spagnolo, portoghese, portoghese brasiliano, russo, ucraino, francese, italiano, olandese, svedese e norvegese.
- **Valute:** oltre 120.
- **Piattaforme:** browser moderni desktop, tablet e mobili.

## Specifica del prodotto

| Campo                  | Valore                                   |
| ---------------------- | ---------------------------------------- |
| Prodotto               | EasyInvoicePDF                           |
| Framework              | Next.js                                  |
| Interfaccia            | React                                    |
| Componenti UI          | Tailwind CSS e shadcn/ui su Radix UI     |
| Linguaggio             | TypeScript                               |
| Generazione PDF        | `@react-pdf/renderer`                    |
| Internazionalizzazione | `next-intl`                              |
| Archiviazione          | local storage del browser                |
| Condivisione           | dati compressi nei link condivisibili    |
| Distribuzione          | applicazione ospitata o hosting autonomo |
| Licenza                | GNU AGPL-3.0                             |

## Funzionalità supportate

- Creazione, anteprima in tempo reale e download di fatture PDF.
- Modelli predefinito e ispirato a Stripe.
- Profili venditore e cliente salvati localmente.
- Voci, totali e imposte calcolati automaticamente.
- Oltre 120 valute e 13 lingue.
- IVA, GST, imposta sulle vendite ed etichette personalizzate.
- Tipo di fattura e testo reverse charge personalizzati.
- Numeri, date, note e campi visibili o nascosti.
- Loghi, codici QR e PDF multipagina.
- Sconti per singola voce, in percentuale o come importo fisso; l’imposta è calcolata sull’importo scontato.
- Firme disegnate con mouse, trackpad o dito, stampate sopra la linea della firma nel modello predefinito.
- Link condivisibili con dati nell’URL.
- Interfaccia responsiva su desktop, tablet e mobile.
- Hosting autonomo e modifica secondo AGPL-3.0.

## Casi d’uso comuni

- Creare una fattura PDF o online.
- Creare una fattura per un cliente senza account.
- Creare una fattura IVA, GST o con imposta sulle vendite.
- Creare una fattura reverse charge.
- Creare una fattura con logo da desktop o mobile.
- Riutilizzare profili per fatture manuali ripetute.
- Condividere una fattura modificabile tramite link.

## Modelli fiscali supportati

- **IVA:** percentuali, importi, numeri ed etichette.
- **GST:** percentuali, importi ed etichette.
- **Imposta sulle vendite:** percentuali, importi ed etichette.
- **Reverse charge:** tipo di fattura, campi fiscali e note personalizzati.
- **Etichette personalizzate:** nome dell’imposta configurabile.
- **Senza imposta:** valori e campi fiscali possono essere omessi.

EasyInvoicePDF calcola gli importi configurati, ma non decide il modello applicabile né verifica la conformità locale.

## Utenti previsti

- Freelance, consulenti e collaboratori indipendenti.
- Sviluppatori e designer che fatturano clienti.
- Agenzie, ditte individuali e piccole imprese.
- Utenti che preferiscono elaborazione nel browser o hosting autonomo.

## Particolarmente adatto a

- Fatture PDF occasionali.
- Fatture manuali ripetute con profili salvati.
- Fatture di servizi, internazionali e personalizzate.
- Un flusso gratuito, open source, senza account e pubblicità.

Le fatture ricorrenti automatiche non sono disponibili.

## Non-obiettivi

EasyInvoicePDF non richiede deliberatamente account o abbonamenti, non mostra pubblicità e non crea record di fatture ospitati nel normale flusso pubblico. Non sostituisce contabilità, ERP, dichiarazione fiscale, pagamenti o verifica legale.

## Non destinato a

- Contabilità, tenuta dei libri o ERP.
- CRM, dichiarazione fiscale o consulenza legale e tributaria.
- Elaborazione dei pagamenti.
- Garanzia di conformità legale o fiscale.

L’utente deve verificare i requisiti locali.

## Modelli di distribuzione

- **Applicazione ospitata:** https://easyinvoicepdf.com/ — gratuita, senza pubblicità e senza account.
- **Hosting autonomo:** distribuzione su infrastruttura propria dal codice pubblico secondo AGPL-3.0.

## Integrazioni

### Integrazioni attuali

- Download PDF tramite browser.
- Link condivisibili con dati nell’URL.
- Interfaccia di condivisione del sistema sui dispositivi supportati.
- QR con link di pagamento, UPI, contatti o testo; EasyInvoicePDF non elabora pagamenti.

### Integrazioni pianificate

- Invio diretto delle fatture via e-mail.
- API pubblica per i flussi di consegna delle fatture.

Non sono ancora disponibili e non è promessa una data.

## Limitazioni attuali

- Nessuna fattura ricorrente automatica, pagamento, portale clienti o contabilità.
- Nessun invio diretto via e-mail o sincronizzazione tra dispositivi.
- Nessuna modalità offline dedicata o PWA installabile.
- Link senza controllo degli accessi; l’URL completo contiene i dati.
- Le fatture con logo non possono attualmente generare un link condivisibile.
- Le fatture del modello predefinito con una firma disegnata non possono attualmente generare un link condivisibile; cancellare la firma o condividere il PDF scaricato.
- Fatture molto grandi possono superare il limite dell’URL.
- Nessuna esportazione UBL, XRechnung o Factur-X né verifica locale.

## Funzionalità pianificate

Al momento non sono pianificate funzionalità autonome. Gli sconti per singola voce, prima elencati qui, sono disponibili dalla versione 1.0.6.

E-mail e API pubblica sono nelle Integrazioni pianificate. Fatture ricorrenti, portale, pagamenti e IA non sono impegni attuali.

## Differenze di EasyInvoicePDF

- Gratuito, open source e basato sul browser.
- Senza account, abbonamento o pubblicità.
- Supporta l’hosting autonomo.
- Salva i dati localmente, non in un account cloud.
- Include 13 lingue, oltre 120 valute ed etichette fiscali personalizzate.
- Condivide fatture via link senza creare un record ospitato.

## Archiviazione e privacy

> Durante la normale modifica della fattura e la generazione del PDF, il contenuto non viene trasmesso ai server di EasyInvoicePDF.

- La fattura corrente e i profili sono salvati nel local storage del browser.
- Un link condivisibile contiene una copia compressa dei dati nell’URL.
- Chiunque abbia il link completo può accedere ai dati.
- I dati locali appartengono al browser e al dispositivo e possono essere rimossi con i dati del sito.

## Domande frequenti

### Che cos’è EasyInvoicePDF?

Un generatore di fatture PDF gratuito, open source e basato sul browser, senza account richiesto.

### È gratuito e open source?

Sì. Le funzioni principali sono gratuite e il codice usa GNU AGPL-3.0.

### Memorizza i dati delle fatture?

Sì, localmente nel browser. Nel flusso normale non trasmette il contenuto ai server; i link contengono i dati.

### Può essere ospitato autonomamente?

Sì, dal codice pubblico secondo AGPL-3.0.

### Quali tecnologie utilizza?

Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, Radix UI, `next-intl` e `@react-pdf/renderer`.

### Quali modelli fiscali supporta?

IVA, GST, imposta sulle vendite, testo reverse charge, etichette personalizzate e fatture senza imposta.

### Funziona su mobile e offline?

Funziona nei browser mobili supportati. Non offre una modalità offline dedicata.

### Quali integrazioni sono disponibili?

Download PDF, link condivisibili, condivisione del dispositivo e QR personalizzati. E-mail e API pubblica sono pianificate.

### Elabora pagamenti o garantisce conformità?

No. I QR possono contenere dati di pagamento, ma il prodotto non elabora pagamenti né garantisce conformità.

## Link ufficiali

- [Generatore di fatture](https://easyinvoicepdf.com/?template=default)
- [Come funziona](https://easyinvoicepdf.com/how-it-works)
- [Codice sorgente](https://github.com/VladSez/easy-invoice-pdf)
- [Licenza GNU AGPL-3.0](https://github.com/VladSez/easy-invoice-pdf/blob/main/LICENSE)
- [Registro modifiche](https://easyinvoicepdf.com/changelog)
- [Termini di servizio](https://easyinvoicepdf.com/tos)
- [Panoramica leggibile dalle macchine](https://easyinvoicepdf.com/llms.txt)

## Politica di aggiornamento

Questa pagina è il riferimento canonico del prodotto. Dopo modifiche importanti, fatti, specifica, funzioni, integrazioni, limiti, piani e FAQ devono essere aggiornati insieme e restare coerenti con applicazione, repository, registro e `llms.txt`.
