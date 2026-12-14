import api from "../axios_api";
import { ApiResponse } from "../response";

/** Text the mirror's AI wrote per language, e.g. { en: "...", it: "..." }. */
export type I18nText = Record<string, string>;

export interface ColourSwatch {
    name: string;
    hex: string;
}

export interface ColourCombination {
    dominant: string;
    accents: string[];
}

export interface HairColourRec {
    shade: string;
    technique: string;
    reason: I18nText;
}

export interface MakeupRec {
    name: I18nText;
    lip: string;
    blush: string;
    eye: string;
    reason: I18nText;
}

/** One finished colour-harmony (armocromia) analysis from the Studio mirror. */
export interface ColorHarmonyResult {
    id: number;
    session_id: string;
    created_at: string;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    gender: "woman" | "man";
    image: string;
    season: string;
    season_name: I18nText;
    undertone: string;
    contrast: string;
    eye_colour: string;
    hair_colour: string;
    wardrobe: ColourSwatch[];
    combinations: ColourCombination[];
    palette_reasoning: I18nText;
    hair_recs: HairColourRec[];
    makeup_recs: MakeupRec[];
    summary: I18nText;
}

export interface ColorHarmonyStats {
    total: number;
    seasons: Record<string, number>;
    undertones: Record<string, number>;
    genders: Record<string, number>;
}

export interface ColorHarmonyData {
    stats: ColorHarmonyStats;
    results: ColorHarmonyResult[];
}

/** GET /studio/colour-harmony/ — 403 when superadmin hasn't enabled Colour harmony for the salon. */
export const getColorHarmonyResults = async (
    params: { from?: string; to?: string } = {}
): Promise<ApiResponse<ColorHarmonyData | null>> => {
    try {
        const response = await api.get("/studio/colour-harmony/", {
            params: { from: params.from || undefined, to: params.to || undefined },
        });
        return {
            success: true,
            status: response.status,
            message: response.data?.message ?? "Success",
            data: response.data?.data as ColorHarmonyData,
        };
    } catch (error: any) {
        console.error("Failed to fetch colour harmony results:", error);
        return {
            success: false,
            status: error?.response?.status ?? 400,
            message: error?.response?.data?.message ?? error?.response?.data?.detail ?? "Failed to fetch colour harmony results",
            data: null,
        };
    }
};
