#include "gpio_led.h"
#include "driver/gpio.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "esp_log.h"

static const char *TAG = "GPIO_LED";

void led_init(void) {
    gpio_config_t io_conf = {
        .pin_bit_mask = 1ULL << LED_GPIO_NUM,
        .mode = GPIO_MODE_OUTPUT,
        .pull_up_en = GPIO_PULLUP_DISABLE,
        .pull_down_en = GPIO_PULLDOWN_DISABLE,
        .intr_type = GPIO_INTR_DISABLE,
    };
    ESP_ERROR_CHECK(gpio_config(&io_conf));
    led_off();
    ESP_LOGI(TAG, "LED init OK on GPIO %d", LED_GPIO_NUM);
}

void led_on(void) {
    gpio_set_level(LED_GPIO_NUM, 1);
}

void led_off(void) {
    gpio_set_level(LED_GPIO_NUM, 0);
}

void led_toggle(void) {
    int level = gpio_get_level(LED_GPIO_NUM);
    gpio_set_level(LED_GPIO_NUM, !level);
}

void led_blink(uint32_t on_ms, uint32_t off_ms) {
    led_on();
    vTaskDelay(pdMS_TO_TICKS(on_ms));
    led_off();
    vTaskDelay(pdMS_TO_TICKS(off_ms));
}

void led_boot_blink(void) {
    for (int i = 0; i < LED_BOOT_BLINK_COUNT; i++) {
        led_blink(LED_BLINK_ON_TIME_MS, LED_BLINK_OFF_TIME_MS);
    }
}

void led_connected(void) {
    led_on();
}

void led_data_sent(void) {
    led_off();
    vTaskDelay(pdMS_TO_TICKS(100));
    led_on();
}