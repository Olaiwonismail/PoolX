"""
Voice the film with a local text-to-speech engine and mix it onto the silent cut.

  python film/voiceover.py --engine kokoro --model kokoro-v1.0.onnx --voices voices-v1.0.bin [--voice af_heart]
  python film/voiceover.py --engine piper --piper piper.exe --model en_US-lessac-medium.onnx

Kokoro (kokoro-onnx) sounds the most natural; Piper is lighter.

Each line starts at its cue (seconds in the 2:58 film). A line that would run past the next cue starts
later if there's room, otherwise it is re-voiced slightly faster (down to 0.85x length). Prints the final
schedule, then writes recordings/film/poolx-film-voiced.mp4.
"""
import argparse, os, subprocess, wave

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FILM = os.path.join(ROOT, 'recordings', 'film', 'poolx-film-3min-silent.mp4')
OUT = os.path.join(ROOT, 'recordings', 'film', 'poolx-film-voiced.mp4')
WORK = os.path.join(ROOT, 'recordings', 'film', 'vo')

# (cue seconds, hard deadline seconds, text). Spellings are tuned for the voice: "Pool X", "U S D C".
LINES = [
    (0.3, 4.0, 'P2P crypto trading depends on liquidity.'),
    (4.0, 10.0, 'Merchants need capital to fulfil buy and sell orders, but accessing enough working capital can be difficult.'),
    (10.2, 14.3, "Meanwhile, many people have capital they'd like to put to work,"),
    (14.3, 20.6, "but don't necessarily want to become P2P merchants themselves."),
    (20.6, 25.2, "And there's no transparent way to connect the two."),
    (25.3, 28.6, 'What if these two groups could connect?'),
    (28.8, 31.0, 'Introducing Pool X,'),
    (31.0, 38.4, 'a community-backed liquidity platform that allows individuals to collectively fund verified P2P merchants using U S D C,'),
    (38.4, 45.0, 'and participate in the profits generated from their trading activity.'),
    (45.2, 47.0, "Here's how it works."),
    (47.0, 51.0, 'Merchants create funding vaults and deposit collateral as security.'),
    (51.0, 56.0, 'Backers contribute U S D C and receive shares representing their ownership of the vault.'),
    (56.0, 59.0, 'Merchants can access capital within predefined limits,'),
    (59.0, 62.6, "and repayments with profit increase the vault's value."),
    (62.6, 69.8, 'Each backer participates proportionally.'),
    # demo clip (1:10–1:50), timed to the 1.75x walkthrough
    (70.0, 75.0, 'Pool X lets anyone back P2P crypto merchants with U S D C. I connect my wallet,'),
    (75.0, 77.0, 'and grab test U S D C.'),
    (77.0, 85.0, 'Each vault shows its share price, pool, repayment record and status. I can sort by track record.'),
    (85.0, 93.0, "In this vault, the merchant's eight hundred dollar bond sits locked as collateral, and their terms and draw limit live on-chain."),
    (93.0, 97.0, 'I deposit five hundred U S D C, confirmed on-chain.'),
    (97.0, 101.0, 'I get shares, which gain value each time the merchant repays with profit.'),
    (101.0, 105.0, 'Every draw and repayment is recorded on-chain.'),
    (105.0, 109.8, "And my portfolio tracks what each position is worth and what it's earned."),
    # Solana
    (110.3, 114.4, 'Solana provides the infrastructure behind Pool X.'),
    (114.4, 120.3, 'Its programs manage vault contributions, merchant collateral, ownership shares and repayment accounting.'),
    (120.3, 124.4, 'U S D C provides a common unit of account,'),
    (124.4, 131.4, 'while on-chain records make deposits, capital movements and repayments independently verifiable.'),
    (131.4, 134.9, "The bond can't be withdrawn, and anyone can liquidate a late draw."),
    # trust
    (135.3, 142.2, 'Pool X makes merchant activity more transparent, by giving backers visibility into how their capital is allocated and how vaults perform.'),
    (142.2, 147.0, 'Collateral and repayment histories provide additional accountability,'),
    (147.0, 153.9, 'although contributors remain exposed to trading and counterparty risks.'),
    # impact
    (154.3, 157.4, 'Merchants get capital to fill more orders and grow.'),
    (157.4, 160.6, 'Backers share in P2P profits without running a desk.'),
    (160.6, 165.8, "And P2P markets get more liquidity where it's needed."),
    # closing
    (166.3, 170.8, "We believe access to P2P liquidity shouldn't be limited to those with large amounts of capital."),
    (170.8, 177.0, 'Pool X. Community-powered liquidity for P2P trading.'),
]
GAP = 0.2  # minimum silence between lines


_kokoro = None


def voice(a, text, path, scale):
    """Voice one line to `path`; `scale` is a length scale (lower = faster). Returns the duration in seconds."""
    global _kokoro
    if a.engine == 'kokoro':
        import soundfile as sf
        from kokoro_onnx import Kokoro
        _kokoro = _kokoro or Kokoro(a.model, a.voices)
        samples, rate = _kokoro.create(text, voice=a.voice, speed=round(1 / scale, 3), lang='en-us')
        sf.write(path, samples, rate)
        return len(samples) / rate
    subprocess.run([a.piper, '--model', a.model, '--output_file', path, '--length_scale', str(scale), '--sentence_silence', '0.15'],
                   input=text.encode('utf-8'), check=True, capture_output=True)
    with wave.open(path) as w:
        return w.getnframes() / w.getframerate()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--engine', choices=['piper', 'kokoro'], default='piper')
    ap.add_argument('--piper', help='piper.exe (piper engine)')
    ap.add_argument('--model', required=True, help='voice .onnx (piper) or kokoro-v1.0.onnx (kokoro)')
    ap.add_argument('--voices', help='voices-v1.0.bin (kokoro engine)')
    ap.add_argument('--voice', default='af_heart', help='kokoro voice name')
    ap.add_argument('--scale', type=float, default=0.95, help='length scale; lower is faster')
    a = ap.parse_args()
    os.makedirs(WORK, exist_ok=True)

    placed, prev_end = [], 0.0
    for i, (cue, deadline, text) in enumerate(LINES):
        path = os.path.join(WORK, f'{i:02d}.wav')
        scale = a.scale
        while True:
            dur = voice(a, text, path, scale)
            start = max(cue, prev_end + GAP)
            if start + dur <= deadline or scale <= 0.85:
                break
            scale = round(scale - 0.05, 2)
        end = start + dur
        flag = '  OVER by %.2fs' % (end - deadline) if end > deadline else ''
        print(f'{start:7.2f}–{end:7.2f}  (cue {cue:6.1f}, by {deadline:6.1f}, x{scale})  {text[:60]}{flag}')
        placed.append((start, path))
        prev_end = end

    inputs, chains = [], []
    for k, (start, path) in enumerate(placed):
        inputs += ['-i', path]
        ms = int(round(start * 1000))
        chains.append(f'[{k + 1}:a]aresample=48000,adelay={ms}|{ms}[a{k}]')
    mix = ''.join(f'[a{k}]' for k in range(len(placed)))
    filt = ';'.join(chains) + f';{mix}amix=inputs={len(placed)}:normalize=0,highpass=f=70,' \
        'acompressor=threshold=-20dB:ratio=2.5:attack=5:release=150,equalizer=f=3500:t=q:w=1:g=1.5,' \
        'loudnorm=I=-16:TP=-1.5:LRA=11,apad[vo]'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', FILM, *inputs, '-filter_complex', filt,
                    '-map', '0:v', '-map', '[vo]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
                    '-shortest', '-movflags', '+faststart', OUT], check=True)
    print('saved', OUT)


if __name__ == '__main__':
    main()
