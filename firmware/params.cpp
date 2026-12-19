#include "params.h"

#include "fw_math.h"

namespace fw {

namespace {

const char* const kWaveLabels[] = {"SAW", "SQR", "TRI", "SIN", "SUPER", "DRAW"};
const char* const kArpOctaveLabels[] = {"1", "2", "3", "4"};
const char* const kOctaveLabels[] = {"-2", "-1", "0", "+1", "+2"};
const char* const kFilterLabels[] = {"LP", "BP", "HP"};
const char* const kModeLabels[] = {"POLY", "MONO", "UNI"};
const char* const kDestLabels[] = {"PITCH", "CUTOFF", "AMP", "MACRO"};
const char* const kSubLabels[] = {"-2 OCT", "-1 OCT", "5TH UP", "+1 OCT"};
const char* const kChorusLabels[] = {"CHORUS", "ENSEMBLE"};
const char* const kSlopeLabels[] = {"12 dB", "24 dB", "LADDER"};
const char* const kSyncLabels[] = {"FREE", "KEY", "VOICE"};
const char* const kArpLabels[] = {"OFF", "UP", "DOWN", "UP-DOWN", "RANDOM", "PLAYED"};
const char* const kEngineLabels[] = {"VA", "FM", "WAVETABLE", "PLUCK"};
const char* const kOnOffLabels[] = {"OFF", "ON"};
const char* const kDetuneModeLabels[] = {"CENTS", "Hz"};
const char* const kLfoOscLabels[] = {"OSC 1", "BOTH", "OSC 2"};

constexpr uint16_t pot(float x) { return (uint16_t)(x * (float)kPotMax + 0.5f); }

}  // namespace

const char* const kSectionNames[SEC_COUNT] = {
    "OSC 1", "OSC 2", "MIXER", "FILTER", "VOICE", "FILTER ENV", "AMP ENV", "LFO", "OUTPUT", "ENGINE",
    "FX 1", "FX 2", "MOD", "ARP",
};

const char* const kEngineWaveName[ENG_COUNT] = {"WAVE", "RATIO", "TABLE", "EXCITER"};
const char* const kEngineMacroName[ENG_COUNT] = {"PULSE WIDTH", "FM AMOUNT", "POSITION", "DAMPING"};
const char* const kEngineColorName[ENG_COUNT] = {"", "FEEDBACK", "", "DECAY"};
const char* const kEngineWaveLabels[ENG_COUNT][WAVE_COUNT] = {
    {"SAW", "SQR", "TRI", "SIN", "SUPER", "DRAW"},
    {"1:1", "2:1", "3:1", "3.5:1", "4:1", "0.5:1"},
    {"TABLE 1", "TABLE 2", "TABLE 3", "TABLE 4", "TABLE 5", "TABLE 6"},
    {"NOISE", "SOFT", "SNAP", "STRING", "PICK", "DRAWN"},
};

// Control order. The first 32 are as in the first build; later panel
// controls follow in the order they were added. With layout B, LFO Osc took
// LFO Sync's place (Sync went to the Mod page) and the last seven were added.
const uint8_t kPanelParams[kPanelCount] = {
    P_OSC1_WAVE, P_OSC1_OCTAVE, P_OSC1_MACRO, P_OSC2_WAVE, P_OSC2_OCTAVE, P_OSC2_DETUNE,
    P_MIX_OSC1, P_MIX_OSC2, P_MIX_SUB, P_MIX_NOISE,
    P_CUTOFF, P_RESONANCE, P_FILT_ENV_AMT, P_KEYTRACK, P_DRIVE, P_FILT_TYPE,
    P_GLIDE, P_VOICE_MODE,
    P_FENV_A, P_FENV_D, P_FENV_S, P_FENV_R, P_AENV_A, P_AENV_D, P_AENV_S, P_AENV_R, P_VELOCITY,
    P_LFO_RATE, P_LFO_DEPTH, P_LFO_SHAPE, P_LFO_DEST,
    P_VOLUME,
    P_ARP_MODE, P_ARP_OCTAVES, P_ARP_TEMPO, P_ARP_GATE,
    P_DRIFT, P_SPREAD, P_XMOD, P_SYNC,
    P_LFO_OSC, P_CHORUS, P_CHORUS_TYPE, P_SUB_OCTAVE,
    P_LFO_FADE, P_SUB_DETUNE, P_OSC2_MACRO, P_UNI_DETUNE, P_VEL_CUTOFF, P_LFO_VIBRATO, P_OSC1_FOLD,
};

bool isPanelParam(int id) {
  for (int i = 0; i < kPanelCount; ++i)
    if (kPanelParams[i] == id) return true;
  return false;
}

const char* const kLfoShapeNames[LFOS_COUNT] = {"SINE", "TRI", "SAW", "SQUARE", "RANDOM"};

// Controller numbers: the usual MIDI number where one exists (1 mod wheel
// and 64 sustain are handled separately), otherwise from the unassigned
// ranges 14-31, 46-63, 85-90 and 102-119 (all of which are now taken), then 3,
// another number the MIDI standard leaves undefined, then 9, the last of those, and 80, the
// first "general purpose" number. Hold is 69, the standard "hold 2".
const ParamDef kParams[P_COUNT] = {
    // key            name          section     kind     steps def        cc   unit          labels         intMin
    {"osc1_wave",     "WAVE",       SEC_OSC1,   PK_STEP, 6,    0,         20,  U_STEP,       kWaveLabels,   0},
    {"osc1_octave",   "OCTAVE",     SEC_OSC1,   PK_STEP, 5,    2,         21,  U_STEP,       kOctaveLabels, 0},
    {"osc1_macro",    "PULSE WIDTH", SEC_OSC1,  PK_POT,  0,    pot(0.0f), 22,  U_PW,         nullptr,       0},
    {"osc2_wave",     "WAVE",       SEC_OSC2,   PK_STEP, 6,    0,         23,  U_STEP,       kWaveLabels,   0},
    {"osc2_octave",   "OCTAVE",     SEC_OSC2,   PK_STEP, 5,    2,         24,  U_STEP,       kOctaveLabels, 0},
    {"osc2_detune",   "DETUNE",     SEC_OSC2,   PK_POT,  0,    pot(0.62f), 25, U_CENTS,      nullptr,       0},
    {"mix_osc1",      "OSC 1",      SEC_MIXER,  PK_POT,  0,    pot(0.8f), 26,  U_PERCENT,    nullptr,       0},
    {"mix_osc2",      "OSC 2",      SEC_MIXER,  PK_POT,  0,    pot(0.6f), 27,  U_PERCENT,    nullptr,       0},
    {"mix_sub",       "SUB",        SEC_MIXER,  PK_POT,  0,    pot(0.0f), 28,  U_PERCENT,    nullptr,       0},
    {"mix_noise",     "NOISE",      SEC_MIXER,  PK_POT,  0,    pot(0.0f), 29,  U_PERCENT,    nullptr,       0},
    {"filter_cutoff", "CUTOFF",     SEC_FILTER, PK_POT,  0,    pot(0.6f), 74,  U_CUTOFF,     nullptr,       0},
    {"filter_resonance", "RESONANCE", SEC_FILTER, PK_POT, 0,   pot(0.2f), 71,  U_PERCENT,    nullptr,       0},
    {"filter_env_amount", "ENV AMOUNT", SEC_FILTER, PK_POT, 0, pot(0.7f), 85,  U_ENVAMT,     nullptr,       0},
    {"filter_keytrack", "KEYTRACK", SEC_FILTER, PK_POT,  0,    pot(0.5f), 86,  U_PERCENT,    nullptr,       0},
    {"filter_drive",  "DRIVE",      SEC_FILTER, PK_POT,  0,    pot(0.0f), 87,  U_PERCENT,    nullptr,       0},
    {"filter_type",   "TYPE",       SEC_FILTER, PK_STEP, 3,    0,         88,  U_STEP,       kFilterLabels, 0},
    {"voice_glide",   "GLIDE",      SEC_VOICE,  PK_POT,  0,    pot(0.0f), 5,   U_GLIDE,      nullptr,       0},
    {"voice_mode",    "MODE",       SEC_VOICE,  PK_STEP, 3,    0,         89,  U_STEP,       kModeLabels,   0},
    {"fenv_attack",   "ATTACK",     SEC_FENV,   PK_POT,  0,    pot(0.05f), 102, U_TIME,      nullptr,       0},
    {"fenv_decay",    "DECAY",      SEC_FENV,   PK_POT,  0,    pot(0.6f), 103, U_TIME,       nullptr,       0},
    {"fenv_sustain",  "SUSTAIN",    SEC_FENV,   PK_POT,  0,    pot(0.3f), 104, U_PERCENT,    nullptr,       0},
    {"fenv_release",  "RELEASE",    SEC_FENV,   PK_POT,  0,    pot(0.6f), 105, U_TIME,       nullptr,       0},
    {"aenv_attack",   "ATTACK",     SEC_AENV,   PK_POT,  0,    pot(0.1f), 73,  U_TIME,       nullptr,       0},
    {"aenv_decay",    "DECAY",      SEC_AENV,   PK_POT,  0,    pot(0.6f), 75,  U_TIME,       nullptr,       0},
    {"aenv_sustain",  "SUSTAIN",    SEC_AENV,   PK_POT,  0,    pot(0.8f), 79,  U_PERCENT,    nullptr,       0},
    {"aenv_release",  "RELEASE",    SEC_AENV,   PK_POT,  0,    pot(0.6f), 72,  U_TIME,       nullptr,       0},
    {"aenv_velocity", "VELOCITY",   SEC_AENV,   PK_POT,  0,    pot(0.6f), 90,  U_PERCENT,    nullptr,       0},
    {"lfo_rate",      "RATE",       SEC_LFO,    PK_POT,  0,    pot(0.7f), 76,  U_LFOHZ,      nullptr,       0},
    {"lfo_depth",     "DEPTH",      SEC_LFO,    PK_POT,  0,    pot(0.0f), 77,  U_PERCENT,    nullptr,       0},
    {"lfo_shape",     "SHAPE",      SEC_LFO,    PK_STEP, 5,    0,         108, U_STEP,       kLfoShapeNames, 0},
    {"lfo_destination", "DESTINATION", SEC_LFO, PK_STEP, 4,    0,         109, U_STEP,       kDestLabels,   0},
    {"volume",        "VOLUME",     SEC_OUTPUT, PK_POT,  0,    pot(0.75f), 7,  U_PERCENT,    nullptr,       0},
    {"unison_detune", "UNISON",     SEC_VOICE,  PK_POT,  51,   pot(0.3f), 110, U_INT_CENTS,  nullptr,       0},
    {"sub_pitch",     "SUB PITCH",  SEC_OSC1,   PK_STEP, 4,    1,         111, U_STEP,       kSubLabels,    0},
    {"bend_range",    "BEND RANGE", SEC_ENGINE, PK_STEP, 12,   1,         112, U_INT_SEMI,   nullptr,       1},
    {"filter_slope",  "FILT SLOPE", SEC_ENGINE, PK_STEP, 3,    1,         113, U_STEP,       kSlopeLabels,  0},
    {"delay_time",    "TIME",       SEC_FX1,    PK_STEP, 101,  55,        46,  U_DLY_TIME,   nullptr,       0},
    {"delay_tone",    "TONE",       SEC_FX1,    PK_STEP, 101,  60,        47,  U_INT_PERCENT, nullptr,      0},
    {"delay_feedback", "FEEDBACK",  SEC_FX1,    PK_STEP, 101,  35,        48,  U_INT_PERCENT, nullptr,      0},
    {"delay_mix",     "MIX",        SEC_FX1,    PK_STEP, 101,  0,         49,  U_INT_PERCENT, nullptr,      0},
    {"chorus",        "CHORUS",     SEC_VOICE,  PK_POT,  0,    pot(0.0f), 50,  U_PERCENT,    nullptr,       0},
    {"reverb_size",   "RVB SIZE",   SEC_FX2,    PK_STEP, 101,  50,        51,  U_RVB_TIME,   nullptr,       0},
    {"reverb_tone",   "RVB TONE",   SEC_FX2,    PK_STEP, 101,  50,        52,  U_INT_PERCENT, nullptr,      0},
    {"reverb_mix",    "RVB MIX",    SEC_FX2,    PK_STEP, 101,  0,         53,  U_INT_PERCENT, nullptr,      0},
    {"lfo_fade",      "FADE",       SEC_LFO,    PK_POT,  0,    pot(0.0f), 54,  U_FADE_TIME,  nullptr,       0},
    {"vel_cutoff",    "VEL>CUTOFF", SEC_FILTER, PK_POT,  0,    pot(0.0f), 55,  U_PERCENT,    nullptr,       0},
    {"fenv_pitch",    "ENV>PITCH",  SEC_MOD,    PK_STEP, 25,   0,         56,  U_INT_SEMI,   nullptr,       0},
    {"lfo_sync",      "LFO SYNC",   SEC_LFO,    PK_STEP, 3,    0,         57,  U_STEP,       kSyncLabels,   0},
    {"arp_mode",      "MODE",       SEC_ARP,    PK_STEP, 6,    0,         58,  U_STEP,       kArpLabels,    0},
    {"arp_tempo",     "TEMPO",      SEC_ARP,    PK_POT,  0,    pot(0.4f), 59,  U_BPM,        nullptr,       0},
    {"arp_octaves",   "OCTAVES",    SEC_ARP,    PK_STEP, 4,    0,         60,  U_STEP,       kArpOctaveLabels, 0},
    {"arp_gate",      "GATE",       SEC_ARP,    PK_POT,  0,    pot(0.474f), 61, U_GATE,      nullptr,       0},
    {"osc1_color",    "COLOR",      SEC_OSC1,   PK_STEP, 101,  0,         62,  U_INT_PERCENT, nullptr,      0},
    {"osc2_macro",    "MACRO",      SEC_OSC2,   PK_POT,  0,    pot(0.0f), 63,  U_PW,         nullptr,       0},
    {"osc2_color",    "COLOR",      SEC_OSC2,   PK_STEP, 101,  0,         114, U_INT_PERCENT, nullptr,      0},
    {"osc1_engine",   "ENGINE",     SEC_OSC1,   PK_STEP, 4,    0,         115, U_STEP,       kEngineLabels, 0},
    {"osc2_engine",   "ENGINE",     SEC_OSC2,   PK_STEP, 4,    0,         116, U_STEP,       kEngineLabels, 0},
    {"hold",          "HOLD",       SEC_ARP,    PK_STEP, 2,    0,         69,  U_STEP,       kOnOffLabels,  0},
    {"voice_drift",   "DRIFT",      SEC_VOICE,  PK_POT,  0,    pot(0.0f), 14,  U_PERCENT,    nullptr,       0},
    {"voice_spread",  "SPREAD",     SEC_VOICE,  PK_POT,  0,    pot(0.0f), 15,  U_PERCENT,    nullptr,       0},
    {"osc_xmod",      "X-MOD",      SEC_OSC2,   PK_POT,  0,    pot(0.0f), 16,  U_PERCENT,    nullptr,       0},
    {"osc_sync",      "SYNC",       SEC_OSC2,   PK_STEP, 2,    0,         17,  U_STEP,       kOnOffLabels,  0},
    {"chorus_type",   "CHORUS TYPE", SEC_VOICE, PK_STEP, 2,    0,         18,  U_STEP,       kChorusLabels, 0},
    {"compress",      "COMPRESS",   SEC_FX2,    PK_STEP, 101,  0,         19,  U_INT_PERCENT, nullptr,      0},
    {"duck",          "DUCK",       SEC_MOD,    PK_STEP, 101,  0,         30,  U_INT_PERCENT, nullptr,      0},
    {"sub_detune",    "SUB TUNE",   SEC_OSC1,   PK_POT,  51,   pot(0.5f), 31,  U_INT_CENTS,  nullptr,       -25},
    {"vocoder",       "VOCODER",    SEC_FX2,    PK_STEP, 101,  0,         106, U_INT_PERCENT, nullptr,      0},
    {"vocoder_formant", "FORMANT",  SEC_FX2,    PK_STEP, 25,   12,        107, U_INT_SEMI,   nullptr,       -12},
    {"vocoder_consonants", "CONSONANTS", SEC_FX2, PK_STEP, 101, 50,       117, U_INT_PERCENT, nullptr,      0},
    {"vocoder_smooth", "SMOOTH",    SEC_FX2,    PK_STEP, 101,  35,        118, U_INT_PERCENT, nullptr,      0},
    {"detune_mode",   "DETUNE BY",  SEC_OSC2,   PK_STEP, 2,    0,         119, U_STEP,       kDetuneModeLabels, 0},
    {"lfo_osc",       "OSC",        SEC_LFO,    PK_STEP, 3,    LFOOSC_BOTH, 3, U_STEP,       kLfoOscLabels, 0},
    {"lfo_vibrato",   "VIBRATO",    SEC_LFO,    PK_POT,  0,    pot(0.0f), 9,   U_PERCENT,    nullptr,       0},
    {"osc1_fold",     "FOLD",       SEC_OSC1,   PK_POT,  0,    pot(0.0f), 80,  U_PERCENT,    nullptr,       0},
};

Params gParams;

void Params::reset() {
  for (int i = 0; i < P_COUNT; ++i) val[i] = kParams[i].def;
}

bool Params::set(int id, int raw) {
  if (id < 0 || id >= P_COUNT) return false;
  const ParamDef& d = kParams[id];
  int hi = d.kind == PK_STEP ? d.steps - 1 : kPotMax;
  uint16_t v = (uint16_t)clampi(raw, 0, hi);
  if (val[id] == v) return false;
  val[id] = v;
  return true;
}

bool Params::setFromCC(int id, int value7) {
  if (id < 0 || id >= P_COUNT) return false;
  const ParamDef& d = kParams[id];
  value7 = clampi(value7, 0, 127);
  if (d.kind == PK_STEP) return set(id, value7 * d.steps / 128);
  return set(id, (value7 * kPotMax + 63) / 127);
}

float Params::frac(int id) const {
  if (kParams[id].kind == PK_POT) return norm(id);
  int n = kParams[id].steps;
  return n > 1 ? (float)val[id] / (float)(n - 1) : 0.0f;
}

float Params::amount(int id) const {
  const ParamDef& d = kParams[id];
  if (d.kind == PK_STEP) return (float)(val[id] + d.intMin);
  return (float)d.intMin + norm(id) * (float)(d.steps > 1 ? d.steps - 1 : 1);
}

int paramForCC(int cc) {
  for (int i = 0; i < P_COUNT; ++i)
    if (kParams[i].cc == cc) return i;
  return -1;
}

float mapCutoffHz(float n) { return 20.0f * exp2f_(n * 10.0f); }

float mapResonanceQ(float n) { return 0.5f * exp2f_(n * 4.585f); }

float mapLadderFeedback(float n) { return 3.9f * n; }

float mapEnvAmtOct(float n) {
  float u = 2.0f * n - 1.0f;
  float a = absf(u);
  if (a < 0.04f) return 0.0f;
  float o = (a - 0.04f) * (6.0f / 0.96f);
  return u < 0.0f ? -o : o;
}

float mapEnvTime(float n) { return 0.001f * exp2f_(n * 13.2877f); }

float mapLfoHz(float n) { return 0.05f * exp2f_(n * 9.2288f); }

float mapGlideTime(float n) { return n < 0.01f ? 0.0f : 0.005f * exp2f_(n * 9.23f); }

float mapDetuneCents(float n) {
  float u = 2.0f * n - 1.0f;
  if (absf(u) < 0.02f) return 0.0f;
  return 100.0f * u * absf(u);
}

float mapDetuneHz(float n) { return mapDetuneCents(n) * 0.1f; }

float mapPulseWidth(float n) { return 0.5f + 0.45f * n; }

DriveSettings mapDrive(float n) {
  // Each stage's trim keeps a signal of typical size at the same peak
  // level, so turning Drive up changes the tone and thickens the sound
  // without a jump in loudness.
  const float kPreLevel = 0.5f, kPostLevel = 0.3f;
  DriveSettings d;
  d.pre = 1.0f + 5.0f * n;
  d.preTrim = tanhf_(kPreLevel) / tanhf_(kPreLevel * d.pre);
  d.post = 1.0f + 3.0f * n + 12.0f * n * n;
  d.postTrim = tanhf_(kPostLevel) / tanhf_(kPostLevel * d.post);
  // Fully clean at zero, and no step in the sound as the knob leaves zero.
  d.mix = clampf(n * 5.0f, 0.0f, 1.0f);
  return d;
}

float driveStage(float x, float gain, float trim, float mix) { return x + mix * (tanhf_(x * gain) * trim - x); }

float mapVolume(float n) { return 1.4f * n * n; }

int mapLfoShape(float n) { return clampi((int)(n * (float)LFOS_COUNT), 0, LFOS_COUNT - 1); }

float mapDelayTime(float f) { return 0.02f * exp2f_(f * 5.2288f); }

float mapTempoBpm(float n) { return floorf_(40.5f + 200.0f * n); }

float mapArpGate(float n) { return 0.05f + 0.95f * n; }

float mapSubRatio(int interval, float detuneCents) {
  static const float kRatio[SUB_COUNT] = {0.25f, 0.5f, 1.4983071f, 2.0f};  // the fifth is seven semitones
  return kRatio[interval >= 0 && interval < SUB_COUNT ? interval : SUB_1_OCT_DOWN] * exp2f_(detuneCents * (1.0f / 1200.0f));
}

CompSettings mapCompress(float amount) {
  // One control does three jobs at once: the threshold comes down from
  // full level to about a tenth, the ratio goes from 1:1 to 4:1, and the
  // make-up gain gives back most of what that takes off the loudest sounds.
  CompSettings c;
  c.threshold = 1.0f - 0.88f * amount;
  c.slope = 1.0f - 1.0f / (1.0f + 3.0f * amount);
  // (not all of it: the first few milliseconds of a note get through before
  // the level is turned down, and with full make-up a big chord's attack
  // would be pushed hard into the output limiter)
  c.makeup = exp2f_(-0.56f * c.slope * log2f_(c.threshold));
  return c;
}

float compressGain(const CompSettings& c, float level) {
  float over = level / c.threshold;
  return (over > 1.0f ? exp2f_(-c.slope * log2f_(over)) : 1.0f) * c.makeup;
}

float duckShape(float phase, float beatSec) {
  float t = phase * beatSec;
  const float kLetThrough = 0.012f;  // seconds: long enough for a note's attack to be heard
  if (t < kLetThrough) return t * (1.0f / kLetThrough);
  return exp2f_(-6.0f * (t - kLetThrough) / beatSec);  // back to nearly full by the next beat
}

float mapReverbTime(float f) { return 0.3f * exp2f_(f * 4.737f); }

float mapFadeTime(float f) { return f < 0.005f ? 0.0f : 0.05f * exp2f_(f * 6.644f); }

}  // namespace fw
