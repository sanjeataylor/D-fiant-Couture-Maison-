#include "httplib.h"
#include "json.hpp"

#include <iostream>
#include <string>

using json = nlohmann::json;

json products = json::array({
    {
        {"id", "w-dress-01"},
        {"name", "The Nocturne Dress"},
        {"gender", "women"},
        {"category", "dresses"},
        {"price", 780},
        {"image", "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=85"},
        {"description", "A statement silhouette designed for confident evenings and memorable occasions."}
    },
    {
        {"id", "w-tailoring-01"},
        {"name", "The Sculpted Blazer"},
        {"gender", "women"},
        {"category", "tailoring"},
        {"price", 620},
        {"image", "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=85"},
        {"description", "Structured tailoring with a clean profile and a distinctly modern character."}
    },
    {
        {"id", "w-coat-01"},
        {"name", "The Afterdark Coat"},
        {"gender", "women"},
        {"category", "outerwear"},
        {"price", 890},
        {"image", "https://images.unsplash.com/photo-1548624149-f2c1a7f6a1a0?auto=format&fit=crop&w=900&q=85"},
        {"description", "A polished outer layer with a strong silhouette and timeless appeal."}
    },
    {
        {"id", "w-top-01"},
        {"name", "The Signature Top"},
        {"gender", "women"},
        {"category", "tops"},
        {"price", 320},
        {"image", "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85"},
        {"description", "A versatile wardrobe piece created to complement both understated and expressive looks."}
    },
    {
        {"id", "w-knit-01"},
        {"name", "The Maison Knit"},
        {"gender", "women"},
        {"category", "knitwear"},
        {"price", 340},
        {"image", "https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=900&q=85"},
        {"description", "A refined knitwear essential for a considered everyday wardrobe."}
    },
    {
        {"id", "w-accessory-01"},
        {"name", "The Essential Bag"},
        {"gender", "women"},
        {"category", "accessories"},
        {"price", 260},
        {"image", "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85"},
        {"description", "A statement accessory designed to finish a look with intention."}
    },
    {
        {"id", "m-tailoring-01"},
        {"name", "The Sovereign Suit"},
        {"gender", "men"},
        {"category", "tailoring"},
        {"price", 920},
        {"image", "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=85"},
        {"description", "Modern tailoring that brings a confident profile to formal dressing."}
    },
    {
        {"id", "m-coat-01"},
        {"name", "The Midnight Coat"},
        {"gender", "men"},
        {"category", "outerwear"},
        {"price", 850},
        {"image", "https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?auto=format&fit=crop&w=900&q=85"},
        {"description", "A sophisticated outer layer for a sharp and composed wardrobe."}
    },
    {
        {"id", "m-shirt-01"},
        {"name", "The Maison Shirt"},
        {"gender", "men"},
        {"category", "shirts"},
        {"price", 280},
        {"image", "https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=900&q=85"},
        {"description", "A clean, adaptable shirt suited to both relaxed and tailored combinations."}
    },
    {
        {"id", "m-knit-01"},
        {"name", "The Nocturne Knit"},
        {"gender", "men"},
        {"category", "knitwear"},
        {"price", 360},
        {"image", "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=900&q=85"},
        {"description", "A modern knitwear piece with understated character and versatile styling."}
    },
    {
        {"id", "m-trouser-01"},
        {"name", "The Tailored Trouser"},
        {"gender", "men"},
        {"category", "tailoring"},
        {"price", 390},
        {"image", "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85"},
        {"description", "A considered tailored essential designed to pair with formal or casual pieces."}
    },
    {
        {"id", "m-jacket-01"},
        {"name", "The Defiant Jacket"},
        {"gender", "men"},
        {"category", "outerwear"},
        {"price", 740},
        {"image", "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85"},
        {"description", "A distinctive jacket that brings a strong edge to everyday styling."}
    }
});

json reviews = json::array();

int nextOrderNumber = 1001;

void sendError(
    httplib::Response& response,
    int status,
    const std::string& message
) {
    response.status = status;

    json result = {
        {"success", false},
        {"message", message}
    };

    response.set_content(result.dump(), "application/json");
}

bool hasText(const json& object, const std::string& field) {
    if (!object.is_object()) {
        return false;
    }

    if (!object.contains(field) || !object[field].is_string()) {
        return false;
    }

    return !object[field].get<std::string>().empty();
}

int main() {
    httplib::Server server;

    server.Get("/api/products", [](const httplib::Request& request,
                                  httplib::Response& response) {
        response.set_content(products.dump(), "application/json");
    });


    server.Get("/api/reviews", [](const httplib::Request& request,
                                  httplib::Response& response) {
        response.set_content(reviews.dump(), "application/json");
    });


    server.Post("/api/reviews", [](const httplib::Request& request,
                                   httplib::Response& response) {
        try {
            json body = json::parse(request.body);

            if (!hasText(body, "name") ||
                !hasText(body, "text") ||
                !body.contains("rating") ||
                !body["rating"].is_number_integer()) {
                sendError(
                    response,
                    400,
                    "Please enter your name, rating and review."
                );
                return;
            }

            std::string name = body["name"].get<std::string>();
            std::string text = body["text"].get<std::string>();
            int rating = body["rating"].get<int>();

            if (name.size() > 60 || text.size() > 600) {
                sendError(
                    response,
                    400,
                    "Your name or review is too long."
                );
                return;
            }

            if (rating < 1 || rating > 5) {
                sendError(
                    response,
                    400,
                    "Please choose a rating from 1 to 5."
                );
                return;
            }

            reviews.push_back({
                {"name", name},
                {"rating", rating},
                {"text", text}
            });

            response.status = 201;

            json result = {
                {"success", true},
                {"message", "Your review has been received."}
            };

            response.set_content(result.dump(), "application/json");
        }
        catch (const std::exception& error) {
            sendError(
                response,
                400,
                "The review could not be processed."
            );
        }
    });

    server.Post("/api/checkout", [](const httplib::Request& request,
                                   httplib::Response& response) {
        try {
            json body = json::parse(request.body);

            if (!body.is_object() ||
                !body.contains("customer") ||
                !body.contains("items") ||
                !body["customer"].is_object() ||
                !body["items"].is_array() ||
                body["items"].empty()) {
                sendError(
                    response,
                    400,
                    "Please provide customer details and at least one item."
                );
                return;
            }

            json customer = body["customer"];

            if (!hasText(customer, "name") ||
                !hasText(customer, "email") ||
                !hasText(customer, "address") ||
                !hasText(customer, "city") ||
                !hasText(customer, "postalCode") ||
                !hasText(customer, "country")) {
                sendError(
                    response,
                    400,
                    "Please complete all shipping details."
                );
                return;
            }

            double total = 0;

            for (const auto& item : body["items"]) {
                if (!item.is_object() ||
                    !hasText(item, "id") ||
                    !hasText(item, "size") ||
                    !item.contains("quantity") ||
                    !item["quantity"].is_number_integer()) {
                    sendError(
                        response,
                        400,
                        "An item in your bag is invalid."
                    );
                    return;
                }

                int quantity = item["quantity"].get<int>();

                if (quantity < 1 || quantity > 20) {
                    sendError(
                        response,
                        400,
                        "An item quantity is invalid."
                    );
                    return;
                }

                std::string size = item["size"].get<std::string>();

                if (size != "XS" &&
                    size != "S" &&
                    size != "M" &&
                    size != "L" &&
                    size != "XL" &&
                    size != "XXL") {
                    sendError(
                        response,
                        400,
                        "A selected size is invalid."
                    );
                    return;
                }

                std::string productId = item["id"].get<std::string>();
                bool productFound = false;

                for (const auto& product : products) {
                    if (product["id"] == productId) {
                        total += product["price"].get<double>() * quantity;
                        productFound = true;
                        break;
                    }
                }

                if (!productFound) {
                    sendError(
                        response,
                        400,
                        "A product in your bag could not be found."
                    );
                    return;
                }
            }

            std::string orderNumber =
                "DCM-" + std::to_string(nextOrderNumber);

            nextOrderNumber += 1;

            json result = {
                {"success", true},
                {"orderNumber", orderNumber},
                {"total", total},
                {"message", "Your order has been received."}
            };

            response.status = 201;
            response.set_content(result.dump(), "application/json");
        }
        catch (const std::exception& error) {
            sendError(
                response,
                400,
                "The order could not be processed."
            );
        }
    });


    if (!server.set_mount_point("/", "./pages")) {
        std::cerr << "Could not find the pages folder." << std::endl;
        return 1;
    }

    std::cout << "DËFIANT COUTURE MAISON is running." << std::endl;
    std::cout << "Open http://localhost:8080/index.html" << std::endl;

    if (!server.listen("127.0.0.1", 8080)) {
        std::cerr << "The server could not start on port 8080." << std::endl;
        return 1;
    }

    return 0;
}