#include "time_sync.h"
#include "esp_log.h"
#include "esp_sntp.h"
#include <time.h>

static const char *TAG = "TIME_SYNC";

esp_err_t time_sync_init(void)
{
    ESP_LOGI(TAG, "Initializing SNTP time synchronization");
    esp_sntp_setoperatingmode(SNTP_OPMODE_POLL);
    esp_sntp_setservername(0, "pool.ntp.org");
    esp_sntp_setservername(1, "time.windows.com");
    esp_sntp_init();
    return ESP_OK;
}

uint32_t time_get_timestamp_ms(void)
{
    time_t now = time(NULL);
    if (now <= 0) {
        return 0;
    }
    return (uint32_t)(now * 1000ULL);
}